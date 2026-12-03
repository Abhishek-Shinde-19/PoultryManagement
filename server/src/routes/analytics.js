import { Router } from 'express';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Shed from '../models/Shed.js';
import Batch from '../models/Batch.js';
import DailyRecord from '../models/DailyRecord.js';
import InventoryItem from '../models/InventoryItem.js';
import Notification from '../models/Notification.js';
import Expense from '../models/Expense.js';
import SensorReading from '../models/SensorReading.js';
import { calculateMortality } from '../utils/farmCalculations.js';

const router = Router(); router.use(authenticate, requireFarmOwner);
const owner = req => req.user._id;
function period(req) {
  const from = req.query.from && !Number.isNaN(Date.parse(req.query.from)) ? new Date(req.query.from) : new Date(Date.now() - 30 * 86_400_000);
  const to = req.query.to && !Number.isNaN(Date.parse(req.query.to)) ? new Date(req.query.to) : new Date();
  return { $gte: from, $lte: to };
}
const dayGroup = { $dateToString: { format: '%Y-%m-%d', date: '$recordDate', timezone: 'UTC' } };
router.get('/dashboard', async (req, res, next) => {
  try {
    const [totalSheds, batches, mortalityAgg, feedAgg, lowInventory, unreadCount, notifications, mortalityTrend, feedTrend, environmentTrend, expensesAgg, sensorTrend] = await Promise.all([
      Shed.countDocuments({ owner: owner(req), status: { $ne: 'Inactive' } }),
      Batch.find({ owner: owner(req) }).populate('shed', 'name identificationNumber').sort({ placementDate: -1 }).limit(100),
      Batch.aggregate([{ $match: { owner: owner(req) } }, { $group: { _id: null, count: { $sum: '$cumulativeMortality' } } }]),
      DailyRecord.aggregate([{ $match: { owner: owner(req) } }, { $group: { _id: null, bags: { $sum: '$feedBags' }, kg: { $sum: '$feedKilograms' } } }]),
      InventoryItem.countDocuments({ owner: owner(req), archived: false, minimumStockQuantity: { $gt: 0 }, $expr: { $lte: ['$currentQuantity', '$minimumStockQuantity'] } }),
      Notification.countDocuments({ user: owner(req), isRead: false }),
      Notification.find({ user: owner(req) }).sort({ createdAt: -1 }).limit(6),
      DailyRecord.aggregate([{ $match: { owner: owner(req), recordDate: period(req) } }, { $group: { _id: dayGroup, mortality: { $sum: '$mortality' } } }, { $sort: { _id: 1 } }]),
      DailyRecord.aggregate([{ $match: { owner: owner(req), recordDate: period(req) } }, { $group: { _id: dayGroup, feedBags: { $sum: '$feedBags' }, feedKilograms: { $sum: '$feedKilograms' } } }, { $sort: { _id: 1 } }]),
      DailyRecord.aggregate([{ $match: { owner: owner(req), recordDate: period(req), $or: [{ temperatureC: { $ne: null } }, { humidityPercent: { $ne: null } }] } }, { $group: { _id: dayGroup, temperatureC: { $avg: '$temperatureC' }, humidityPercent: { $avg: '$humidityPercent' }, source: { $first: '$environmentSource' } } }, { $sort: { _id: 1 } }]),
      Expense.aggregate([{ $match: { owner: owner(req), date: period(req) } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      SensorReading.aggregate([{ $match: { owner: owner(req), timestamp: { $gte: period(req).$gte, $lte: period(req).$lte } } }, { $group: { _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp', timezone: 'UTC' } } }, hardwareTemperature: { $avg: { $cond: [{ $eq: ['$simulated', false] }, '$temperatureC', null] } }, hardwareHumidity: { $avg: { $cond: [{ $eq: ['$simulated', false] }, '$humidityPercent', null] } }, simulatedTemperature: { $avg: { $cond: ['$simulated', '$temperatureC', null] } }, simulatedHumidity: { $avg: { $cond: ['$simulated', '$humidityPercent', null] } } } }, { $sort: { '_id.day': 1 } }, { $project: { _id: '$_id.day', hardwareTemperature: 1, hardwareHumidity: 1, simulatedTemperature: 1, simulatedHumidity: 1 } }])
    ]);
    const active = batches.filter(batch => batch.status === 'Active');
    const currentBirds = active.reduce((sum, batch) => sum + calculateMortality(batch.initialBirds, batch.cumulativeMortality).liveBirds, 0);
    const feed = feedAgg[0] || { bags: 0, kg: 0 };
    const mortality = mortalityAgg[0]?.count || 0;
    const performance = batches.slice(0, 10).map(batch => ({ id: batch.id, batchId: batch.batchId, name: batch.name, status: batch.status, ...calculateMortality(batch.initialBirds, batch.cumulativeMortality), initialBirds: batch.initialBirds, feedKilograms: 0, fcr: null, shed: batch.shed }));
    const batchIds = performance.map(batch => batch.id);
    const batchFeed = batchIds.length ? await DailyRecord.aggregate([{ $match: { owner: owner(req), batch: { $in: batches.slice(0, 10).map(batch => batch._id) } } }, { $group: { _id: '$batch', feedKilograms: { $sum: '$feedKilograms' }, latestWeightKg: { $avg: '$averageBirdWeightKg' } } }]) : [];
    const feedMap = new Map(batchFeed.map(row => [String(row._id), row]));
    for (const row of performance) { const agg = feedMap.get(row.id); if (agg) { row.feedKilograms = agg.feedKilograms; row.averageBirdWeightKg = agg.latestWeightKg; } }
    res.json({ data: { summary: { totalSheds, activeBatches: active.length, currentLiveBirds: currentBirds, totalMortality: mortality, feedBags: feed.bags, feedKilograms: feed.kg, lowInventory, unreadNotifications: unreadCount, expensesInPeriod: expensesAgg[0]?.total || 0 }, mortalityTrend, feedTrend, environmentTrend, sensorTrend, batchPerformance: performance, recentNotifications: notifications } });
  } catch (error) { next(error); }
});
export default router;
