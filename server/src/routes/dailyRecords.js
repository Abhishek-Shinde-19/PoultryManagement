import { Router } from 'express';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Batch from '../models/Batch.js';
import DailyRecord from '../models/DailyRecord.js';
import { utcDay } from '../utils/farmCalculations.js';

const router = Router();
router.use(authenticate, requireFarmOwner);
const allowed = ['feedBags', 'feedKilograms', 'mortality', 'waterLitres', 'temperatureC', 'humidityPercent', 'averageBirdWeightKg', 'remarks'];
function values(body) {
  const result = {};
  for (const field of allowed) if (body[field] !== undefined) result[field] = field === 'remarks' ? String(body[field]).trim() : Number(body[field]);
  for (const field of allowed.filter(name => name !== 'remarks')) if (result[field] !== undefined && !Number.isFinite(result[field])) return null;
  for (const field of ['feedBags', 'feedKilograms', 'mortality', 'waterLitres', 'averageBirdWeightKg']) if (result[field] !== undefined && result[field] < 0) return null;
  if (result.temperatureC !== undefined && (result.temperatureC < -10 || result.temperatureC > 60)) return null;
  if (result.humidityPercent !== undefined && (result.humidityPercent < 0 || result.humidityPercent > 100)) return null;
  return result;
}
const userId = req => req.user._id;
const noBatch = res => res.status(404).json({ error: { code: 'BATCH_NOT_FOUND', message: 'Batch not found on your farm.' } });

router.get('/', async (req, res, next) => {
  try {
    const query = { owner: userId(req) };
    if (req.query.batchId) query.batch = req.query.batchId;
    if (req.query.from || req.query.to) { query.recordDate = {}; if (req.query.from && utcDay(req.query.from)) query.recordDate.$gte = utcDay(req.query.from); if (req.query.to && utcDay(req.query.to)) query.recordDate.$lte = utcDay(req.query.to); }
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const [records, total] = await Promise.all([DailyRecord.find(query).populate('batch', 'batchId name shed').sort({ recordDate: -1 }).skip((page - 1) * limit).limit(limit), DailyRecord.countDocuments(query)]);
    res.json({ data: records, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  let reserved = false;
  try {
    const date = utcDay(req.body.date);
    const data = values(req.body);
    if (!date || !data || !req.body.batchId || !('feedBags' in data || 'feedKilograms' in data || 'mortality' in data || 'waterLitres' in data || 'temperatureC' in data || 'humidityPercent' in data || 'averageBirdWeightKg' in data)) return res.status(400).json({ error: { code: 'INVALID_DAILY_RECORD', message: 'Provide a valid date and at least one valid farm reading.' } });
    const batch = await Batch.findOne({ _id: req.body.batchId, owner: userId(req), status: 'Active' });
    if (!batch) return noBatch(res);
    const mortality = data.mortality || 0;
    const updated = await Batch.findOneAndUpdate({ _id: batch._id, owner: userId(req), status: 'Active', $expr: { $lte: [{ $add: ['$cumulativeMortality', mortality] }, '$initialBirds'] } }, { $inc: { cumulativeMortality: mortality } }, { new: true });
    if (!updated) return res.status(409).json({ error: { code: 'MORTALITY_EXCEEDS_PLACEMENT', message: 'Cumulative mortality cannot exceed the initial bird quantity.' } });
    reserved = true;
    const record = await DailyRecord.create({ ...data, owner: userId(req), createdBy: userId(req), batch: batch._id, recordDate: date, environmentSource: 'manual' });
    res.status(201).json({ data: record, cumulativeMortality: updated.cumulativeMortality, liveBirds: updated.initialBirds - updated.cumulativeMortality });
  } catch (error) {
    if (reserved && req.body.batchId && Number(req.body.mortality || 0) > 0) await Batch.updateOne({ _id: req.body.batchId, owner: userId(req) }, { $inc: { cumulativeMortality: -Number(req.body.mortality) } }).catch(() => {});
    if (error.code === 11000) return res.status(409).json({ error: { code: 'DAILY_RECORD_EXISTS', message: 'A daily record already exists for this batch and date.' } });
    next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  let delta = 0;
  let batchId;
  let reserved = false;
  try {
    const record = await DailyRecord.findOne({ _id: req.params.id, owner: userId(req) });
    if (!record) return res.status(404).json({ error: { code: 'RECORD_NOT_FOUND', message: 'Daily record not found.' } });
    const data = values(req.body);
    if (!data) return res.status(400).json({ error: { code: 'INVALID_DAILY_RECORD', message: 'One or more measurements are invalid.' } });
    if (req.body.date !== undefined) { const date = utcDay(req.body.date); if (!date) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Use a valid YYYY-MM-DD date.' } }); data.recordDate = date; }
    if (req.body.batchId !== undefined && String(req.body.batchId) !== String(record.batch)) return res.status(400).json({ error: { code: 'BATCH_IMMUTABLE', message: 'A record cannot be moved to another batch.' } });
    if (data.mortality !== undefined) {
      delta = data.mortality - record.mortality; batchId = record.batch;
      const batch = await Batch.findOneAndUpdate({ _id: batchId, owner: userId(req), $expr: { $lte: [{ $add: ['$cumulativeMortality', delta] }, '$initialBirds'] } }, { $inc: { cumulativeMortality: delta } }, { new: true });
      if (!batch) return res.status(409).json({ error: { code: 'MORTALITY_EXCEEDS_PLACEMENT', message: 'Cumulative mortality cannot exceed the initial bird quantity.' } });
      reserved = true;
    }
    const saved = await DailyRecord.findOneAndUpdate({ _id: record._id, owner: userId(req), updatedAt: record.updatedAt }, data, { new: true, runValidators: true });
    if (!saved) { if (reserved) await Batch.updateOne({ _id: batchId }, { $inc: { cumulativeMortality: -delta } }); return res.status(409).json({ error: { code: 'RECORD_CHANGED', message: 'This record changed while you were editing it. Refresh and try again.' } }); }
    res.json({ data: saved });
  } catch (error) {
    if (reserved) await Batch.updateOne({ _id: batchId, owner: userId(req) }, { $inc: { cumulativeMortality: -delta } }).catch(() => {});
    if (error.code === 11000) return res.status(409).json({ error: { code: 'DAILY_RECORD_EXISTS', message: 'A daily record already exists for this batch and date.' } });
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const record = await DailyRecord.findOne({ _id: req.params.id, owner: userId(req) });
    if (!record) return res.status(404).json({ error: { code: 'RECORD_NOT_FOUND', message: 'Daily record not found.' } });
    const batch = await Batch.findOneAndUpdate({ _id: record.batch, owner: userId(req), cumulativeMortality: { $gte: record.mortality } }, { $inc: { cumulativeMortality: -record.mortality } }, { new: true });
    if (!batch) return res.status(409).json({ error: { code: 'BATCH_CHANGED', message: 'Could not safely update batch mortality.' } });
    await record.deleteOne(); res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
