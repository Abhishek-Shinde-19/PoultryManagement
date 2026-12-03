import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import Enquiry from '../models/Enquiry.js';

const router = Router(); router.use(authenticate, authorize('super_admin'));
router.get('/', async (req, res, next) => {
  try {
    const query = {};
    if (['pending', 'resolved'].includes(req.query.status)) query.status = req.query.status;
    if (req.query.search) { const term = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80); query.$or = [{ name: { $regex: term, $options: 'i' } }, { email: { $regex: term, $options: 'i' } }, { subject: { $regex: term, $options: 'i' } }]; }
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const [data, total] = await Promise.all([Enquiry.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Enquiry.countDocuments(query)]);
    res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});
router.patch('/:id', async (req, res, next) => {
  try {
    if (!['pending', 'resolved'].includes(req.body.status)) return res.status(400).json({ error: { code: 'INVALID_STATUS', message: 'Status must be pending or resolved.' } });
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true });
    if (!enquiry) return res.status(404).json({ error: { code: 'ENQUIRY_NOT_FOUND', message: 'Enquiry not found.' } });
    res.json({ data: enquiry });
  } catch (error) { next(error); }
});
router.delete('/:id', async (req, res, next) => {
  try { const enquiry = await Enquiry.findByIdAndDelete(req.params.id); if (!enquiry) return res.status(404).json({ error: { code: 'ENQUIRY_NOT_FOUND', message: 'Enquiry not found.' } }); res.status(204).end(); }
  catch (error) { next(error); }
});
export default router;
