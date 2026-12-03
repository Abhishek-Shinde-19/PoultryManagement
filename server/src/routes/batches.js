import { Router } from 'express';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Batch from '../models/Batch.js';
import DailyRecord from '../models/DailyRecord.js';
import Shed from '../models/Shed.js';
import { calculateMortality, utcDay } from '../utils/farmCalculations.js';
import { upsertNotification } from '../services/notifications.js';

const router = Router();
router.use(authenticate, requireFarmOwner);
const owner = req => req.user._id;
const allowed = ['batchId', 'name', 'shed', 'contractingCompany', 'placementDate', 'initialBirds', 'expectedCompletionDate', 'actualCompletionDate', 'status', 'notes'];
function input(body) { return Object.fromEntries(allowed.filter(key => body[key] !== undefined).map(key => [key, typeof body[key] === 'string' ? body[key].trim() : body[key]])); }
function validDate(value) { const d = new Date(value); return Number.isNaN(d.valueOf()) ? null : d; }
async function addMetrics(batches) {
  if (!batches.length) return [];
  const ids = batches.map(batch => batch._id);
  const feeds = await DailyRecord.aggregate([{ $match: { batch: { $in: ids } } }, { $group: { _id: '$batch', feedBags: { $sum: '$feedBags' }, feedKilograms: { $sum: '$feedKilograms' } } }]);
  const byId = new Map(feeds.map(entry => [String(entry._id), entry]));
  return batches.map(batch => { const plain = batch.toObject ? batch.toObject() : batch; return { ...plain, ...calculateMortality(batch.initialBirds, batch.cumulativeMortality), ...(byId.get(String(batch._id)) || { feedBags: 0, feedKilograms: 0 }) }; });
}

router.get('/', async (req, res, next) => {
  try {
    const query = { owner: owner(req) };
    if (['Planned', 'Active', 'Completed', 'Cancelled'].includes(req.query.status)) query.status = req.query.status;
    if (req.query.from || req.query.to) { query.placementDate = {}; if (req.query.from && validDate(req.query.from)) query.placementDate.$gte = validDate(req.query.from); if (req.query.to && validDate(req.query.to)) query.placementDate.$lte = validDate(req.query.to); }
    if (req.query.search) query.$or = [{ name: { $regex: String(req.query.search).slice(0, 80), $options: 'i' } }, { batchId: { $regex: String(req.query.search).slice(0, 80), $options: 'i' } }];
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const [batches, total] = await Promise.all([Batch.find(query).populate('shed', 'name identificationNumber type').sort({ placementDate: -1 }).skip((page - 1) * limit).limit(limit), Batch.countDocuments(query)]);
    res.json({ data: await addMetrics(batches), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = input(req.body);
    const placementDate = validDate(data.placementDate);
    const initialBirds = Number(data.initialBirds);
    const shed = await Shed.findOne({ _id: data.shed, owner: owner(req) });
    if (!data.batchId || !data.name || !shed || !placementDate || !Number.isInteger(initialBirds) || initialBirds < 1 || initialBirds > shed.capacity) return res.status(400).json({ error: { code: 'INVALID_BATCH', message: 'Provide a batch ID, name, valid placement date, positive chick quantity within shed capacity, and an authorized shed.' } });
    data.placementDate = placementDate; data.initialBirds = initialBirds; data.owner = owner(req);
    if (data.expectedCompletionDate) { data.expectedCompletionDate = validDate(data.expectedCompletionDate); if (!data.expectedCompletionDate) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Expected completion date is invalid.' } }); }
    if (data.status === 'Active' && shed.status !== 'Active') return res.status(409).json({ error: { code: 'SHED_INACTIVE', message: 'An active batch requires an active shed.' } });
    const batch = await Batch.create(data);
    try { await upsertNotification({ user: owner(req), title: 'Batch created', message: `Batch ${batch.name} (${batch.batchId}) was created with status ${batch.status}.`, type: 'batch', severity: 'info', relatedEntityId: batch._id, dedupeKey: `batch-created:${batch._id}` }); } catch (notificationError) { console.error('Batch notification failed:', notificationError.message); }
    res.status(201).json({ data: { ...batch.toObject(), ...calculateMortality(initialBirds, 0), feedBags: 0, feedKilograms: 0 } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: { code: 'BATCH_CONFLICT', message: 'The batch ID is already used or the shed already has an active batch.' } });
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.id, owner: owner(req) }).populate('shed', 'name identificationNumber type capacity');
    if (!batch) return res.status(404).json({ error: { code: 'BATCH_NOT_FOUND', message: 'Batch not found.' } });
    res.json({ data: (await addMetrics([batch]))[0] });
  } catch (error) { next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const data = input(req.body);
    const existing = await Batch.findOne({ _id: req.params.id, owner: owner(req) });
    if (!existing) return res.status(404).json({ error: { code: 'BATCH_NOT_FOUND', message: 'Batch not found.' } });
    if (data.initialBirds !== undefined) return res.status(409).json({ error: { code: 'PLACEMENT_LOCKED', message: 'Placement quantity cannot be changed after the batch is created.' } });
    if (data.placementDate && !validDate(data.placementDate)) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Placement date is invalid.' } });
    if (data.expectedCompletionDate && !validDate(data.expectedCompletionDate)) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Expected completion date is invalid.' } });
    if (data.expectedCompletionDate) data.expectedCompletionDate = validDate(data.expectedCompletionDate);
    if (data.placementDate) data.placementDate = validDate(data.placementDate);
    if (data.shed && !await Shed.exists({ _id: data.shed, owner: owner(req) })) return res.status(400).json({ error: { code: 'INVALID_SHED', message: 'Choose a shed on your farm.' } });
    if (data.status === 'Active') {
      const shedId = data.shed || existing.shed;
      const shed = await Shed.findOne({ _id: shedId, owner: owner(req), status: 'Active' });
      if (!shed || shed.capacity < existing.initialBirds) return res.status(409).json({ error: { code: 'SHED_UNAVAILABLE', message: 'The batch requires an active shed with enough capacity.' } });
    }
    if (data.status === 'Completed') data.actualCompletionDate = validDate(data.actualCompletionDate || new Date());
    if (data.actualCompletionDate && !validDate(data.actualCompletionDate)) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Completion date is invalid.' } });
    const batch = await Batch.findOneAndUpdate({ _id: req.params.id, owner: owner(req) }, data, { new: true, runValidators: true }).populate('shed', 'name identificationNumber type');
    if (data.status && data.status !== existing.status) { try { await upsertNotification({ user: owner(req), title: 'Batch status updated', message: `${batch.name} (${batch.batchId}) is now ${batch.status}.`, type: 'batch', severity: 'info', relatedEntityId: batch._id, dedupeKey: `batch-status:${batch._id}:${batch.status}` }); } catch (notificationError) { console.error('Batch notification failed:', notificationError.message); } }
    res.json({ data: (await addMetrics([batch]))[0] });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ error: { code: 'SHED_OCCUPIED', message: 'This shed already has an active batch.' } }); next(error); }
});

export default router;
