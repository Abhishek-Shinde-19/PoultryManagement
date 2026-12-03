import { Router } from 'express';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Batch from '../models/Batch.js';
import CompanySupply from '../models/CompanySupply.js';

const router = Router(); router.use(authenticate, requireFarmOwner);
router.get('/', async (req, res, next) => {
  try {
    const query = { owner: req.user._id };
    if (req.query.batchId) query.batch = req.query.batchId;
    if (['Chicks', 'Feed', 'Medicines', 'Other'].includes(req.query.supplyType)) query.supplyType = req.query.supplyType;
    const records = await CompanySupply.find(query).populate('batch', 'batchId name').sort({ dateReceived: -1 }).limit(500);
    res.json({ data: records });
  } catch (error) { next(error); }
});
router.post('/', async (req, res, next) => {
  try {
    const { batchId, companyName, supplyType, itemName, quantity, unit, dateReceived, notes = '' } = req.body;
    const batch = await Batch.findOne({ _id: batchId, owner: req.user._id });
    const date = new Date(dateReceived);
    if (!batch || !String(companyName || '').trim() || !['Chicks', 'Feed', 'Medicines', 'Other'].includes(supplyType) || !String(itemName || '').trim() || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0 || !String(unit || '').trim() || Number.isNaN(date.valueOf())) return res.status(400).json({ error: { code: 'INVALID_SUPPLY', message: 'Provide a valid authorized batch, company, supply type, item, positive quantity, unit and date.' } });
    const entry = await CompanySupply.create({ owner: req.user._id, batch: batch._id, companyName: String(companyName).trim(), supplyType, itemName: String(itemName).trim(), quantity: Number(quantity), unit: String(unit).trim(), dateReceived: date, notes });
    res.status(201).json({ data: entry });
  } catch (error) { next(error); }
});
router.patch('/:id', async (req, res, next) => {
  try {
    const allowed = ['companyName', 'supplyType', 'itemName', 'quantity', 'unit', 'dateReceived', 'notes'];
    const patch = Object.fromEntries(allowed.filter(k => req.body[k] !== undefined).map(k => [k, req.body[k]]));
    const entry = await CompanySupply.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, patch, { new: true, runValidators: true });
    if (!entry) return res.status(404).json({ error: { code: 'SUPPLY_NOT_FOUND', message: 'Supply record not found.' } });
    res.json({ data: entry });
  } catch (error) { next(error); }
});
export default router;
