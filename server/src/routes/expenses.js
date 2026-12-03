import { Router } from 'express';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Batch from '../models/Batch.js';
import Expense from '../models/Expense.js';

const router = Router(); router.use(authenticate, requireFarmOwner);
const categories = ['Electricity', 'Labour', 'Maintenance', 'Cleaning', 'Disinfection', 'Other'];
function filters(req) {
  const query = { owner: req.user._id };
  if (categories.includes(req.query.category)) query.category = req.query.category;
  if (req.query.batchId) query.batch = req.query.batchId;
  if (req.query.from || req.query.to) { query.date = {}; if (req.query.from && !Number.isNaN(Date.parse(req.query.from))) query.date.$gte = new Date(req.query.from); if (req.query.to && !Number.isNaN(Date.parse(req.query.to))) query.date.$lte = new Date(req.query.to); }
  return query;
}
router.get('/summary/monthly', async (req, res, next) => {
  try {
    const year = Number.parseInt(req.query.year, 10) || new Date().getFullYear();
    if (year < 2000 || year > 2100) return res.status(400).json({ error: { code: 'INVALID_YEAR', message: 'Year must be between 2000 and 2100.' } });
    const data = await Expense.aggregate([{ $match: { owner: req.user._id, date: { $gte: new Date(`${year}-01-01T00:00:00.000Z`), $lt: new Date(`${year + 1}-01-01T00:00:00.000Z`) } } }, { $group: { _id: { $month: '$date' }, totalAmount: { $sum: '$amount' }, entries: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
    res.json({ data: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, totalAmount: data.find(row => row._id === i + 1)?.totalAmount || 0, entries: data.find(row => row._id === i + 1)?.entries || 0 })) });
  } catch (error) { next(error); }
});
router.get('/', async (req, res, next) => {
  try {
    const query = filters(req), page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const [data, total, sum] = await Promise.all([Expense.find(query).populate('batch', 'batchId name').sort({ date: -1 }).skip((page - 1) * limit).limit(limit), Expense.countDocuments(query), Expense.aggregate([{ $match: query }, { $group: { _id: null, totalAmount: { $sum: '$amount' } } }])]);
    res.json({ data, totalAmount: sum[0]?.totalAmount || 0, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});
router.post('/', async (req, res, next) => {
  try {
    const amount = Number(req.body.amount), date = new Date(req.body.date);
    if (!categories.includes(req.body.category) || !Number.isFinite(amount) || amount <= 0 || Number.isNaN(date.valueOf())) return res.status(400).json({ error: { code: 'INVALID_EXPENSE', message: 'Choose an expense category, positive amount and valid date.' } });
    if (req.body.batchId && !await Batch.exists({ _id: req.body.batchId, owner: req.user._id })) return res.status(400).json({ error: { code: 'INVALID_BATCH', message: 'Choose a batch on your farm.' } });
    const expense = await Expense.create({ owner: req.user._id, batch: req.body.batchId || undefined, category: req.body.category, amount, date, description: String(req.body.description || '').slice(0, 2000), paymentMethod: String(req.body.paymentMethod || '').slice(0, 60) });
    res.status(201).json({ data: expense });
  } catch (error) { next(error); }
});
router.patch('/:id', async (req, res, next) => {
  try {
    const fields = ['category', 'amount', 'date', 'description', 'paymentMethod', 'batch'];
    const patch = Object.fromEntries(fields.filter(key => req.body[key] !== undefined).map(key => [key, req.body[key]]));
    if (patch.batch && !await Batch.exists({ _id: patch.batch, owner: req.user._id })) return res.status(400).json({ error: { code: 'INVALID_BATCH', message: 'Choose a batch on your farm.' } });
    const expense = await Expense.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, patch, { new: true, runValidators: true });
    if (!expense) return res.status(404).json({ error: { code: 'EXPENSE_NOT_FOUND', message: 'Expense not found.' } });
    res.json({ data: expense });
  } catch (error) { next(error); }
});
router.delete('/:id', async (req, res, next) => {
  try { const expense = await Expense.findOneAndDelete({ _id: req.params.id, owner: req.user._id }); if (!expense) return res.status(404).json({ error: { code: 'EXPENSE_NOT_FOUND', message: 'Expense not found.' } }); res.status(204).end(); }
  catch (error) { next(error); }
});
export default router;
