import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import Notification from '../models/Notification.js';

const router = Router(); router.use(authenticate);
router.get('/', async (req, res, next) => {
  try {
    const query = { user: req.user._id };
    if (req.query.unread === 'true') query.isRead = false;
    if (['low_inventory', 'medicine_expiry', 'temperature', 'humidity', 'sensor_offline', 'missing_record', 'batch', 'inventory', 'community'].includes(req.query.type)) query.type = req.query.type;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const [data, total, unreadCount] = await Promise.all([Notification.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Notification.countDocuments(query), Notification.countDocuments({ user: req.user._id, isRead: false })]);
    res.json({ data, unreadCount, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});
router.patch('/read-all', async (req, res, next) => {
  try { const result = await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } }); res.json({ data: { modified: result.modifiedCount } }); }
  catch (error) { next(error); }
});
router.patch('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: { isRead: true } }, { new: true });
    if (!notification) return res.status(404).json({ error: { code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' } });
    res.json({ data: notification });
  } catch (error) { next(error); }
});
export default router;
