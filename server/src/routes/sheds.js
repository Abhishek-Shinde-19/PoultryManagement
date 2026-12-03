import { Router } from 'express';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Shed from '../models/Shed.js';
import Batch from '../models/Batch.js';

const router = Router();
router.use(authenticate, requireFarmOwner);
const ownerId = req => req.user._id;
const fields = ['name', 'identificationNumber', 'type', 'capacity', 'location', 'description', 'status'];
function payload(body) { return Object.fromEntries(fields.filter(key => body[key] !== undefined).map(key => [key, typeof body[key] === 'string' ? body[key].trim() : body[key]])); }

router.get('/', async (req, res, next) => {
  try {
    const sheds = await Shed.find({ owner: ownerId(req) }).sort({ createdAt: -1 }).lean();
    const counts = await Batch.aggregate([{ $match: { owner: sheds[0]?.owner || req.user._id } }, { $group: { _id: '$shed', batchCount: { $sum: 1 }, activeBatches: { $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] } } } }]);
    const byShed = new Map(counts.map(item => [String(item._id), item]));
    res.json({ data: sheds.map(shed => ({ ...shed, ...byShed.get(String(shed._id)), batchCount: byShed.get(String(shed._id))?.batchCount || 0, activeBatches: byShed.get(String(shed._id))?.activeBatches || 0 })) });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = payload(req.body);
    if (!data.name || !data.identificationNumber || !['Open', 'EC'].includes(data.type) || !Number.isInteger(Number(data.capacity)) || Number(data.capacity) < 1) return res.status(400).json({ error: { code: 'INVALID_SHED', message: 'Name, unique ID, shed type and positive integer capacity are required.' } });
    const shed = await Shed.create({ ...data, capacity: Number(data.capacity), owner: ownerId(req) });
    res.status(201).json({ data: shed });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ error: { code: 'SHED_ID_IN_USE', message: 'That shed identification number is already in use.' } }); next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const shed = await Shed.findOne({ _id: req.params.id, owner: ownerId(req) });
    if (!shed) return res.status(404).json({ error: { code: 'SHED_NOT_FOUND', message: 'Shed not found.' } });
    const batches = await Batch.find({ shed: shed._id, owner: shed.owner }).sort({ placementDate: -1 }).lean();
    res.json({ data: { shed, batches } });
  } catch (error) { next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const data = payload(req.body);
    if (data.type && !['Open', 'EC'].includes(data.type)) return res.status(400).json({ error: { code: 'INVALID_SHED', message: 'Shed type must be Open or EC.' } });
    if (data.capacity !== undefined && (!Number.isInteger(Number(data.capacity)) || Number(data.capacity) < 1)) return res.status(400).json({ error: { code: 'INVALID_SHED', message: 'Capacity must be a positive integer.' } });
    const current = await Shed.findOne({ _id: req.params.id, owner: ownerId(req) });
    if (!current) return res.status(404).json({ error: { code: 'SHED_NOT_FOUND', message: 'Shed not found.' } });
    if (data.capacity && await Batch.exists({ shed: current._id, status: 'Active', initialBirds: { $gt: Number(data.capacity) } })) return res.status(409).json({ error: { code: 'CAPACITY_TOO_LOW', message: 'Capacity cannot be reduced below the active batch size.' } });
    const shed = await Shed.findOneAndUpdate({ _id: current._id, owner: ownerId(req) }, data, { new: true, runValidators: true });
    res.json({ data: shed });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const shed = await Shed.findOne({ _id: req.params.id, owner: ownerId(req) });
    if (!shed) return res.status(404).json({ error: { code: 'SHED_NOT_FOUND', message: 'Shed not found.' } });
    if (await Batch.exists({ shed: shed._id })) return res.status(409).json({ error: { code: 'SHED_HAS_HISTORY', message: 'A shed with batch history cannot be deleted. Set its status to Inactive instead.' } });
    await shed.deleteOne(); res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
