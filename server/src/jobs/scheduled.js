import cron from 'node-cron';
import InventoryItem from '../models/InventoryItem.js';
import IoTDevice from '../models/IoTDevice.js';
import Batch from '../models/Batch.js';
import DailyRecord from '../models/DailyRecord.js';
import Notification from '../models/Notification.js';
import { upsertNotification } from '../services/notifications.js';

const timezone = process.env.FARM_TIME_ZONE || 'Asia/Kolkata';
const expiryDays = Number(process.env.MEDICINE_EXPIRY_WARNING_DAYS || 30);
const offlineMinutes = Number(process.env.SENSOR_OFFLINE_MINUTES || 15);
const dateInFarmZone = date => new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

async function checkExpiry() {
  const now = new Date();
  const soon = new Date(now.getTime() + expiryDays * 86_400_000);
  const items = await InventoryItem.find({ archived: false, category: 'Medicines', expiryDate: { $lte: soon } }).select('owner itemName expiryDate');
  for (const item of items) {
    const expired = item.expiryDate < now;
    await upsertNotification({ user: item.owner, title: expired ? 'Medicine expired' : 'Medicine expiry approaching', message: `${item.itemName} ${expired ? 'expired' : 'expires'} on ${dateInFarmZone(item.expiryDate)}. Check the pack and follow farm guidance.`, type: 'medicine_expiry', severity: expired ? 'critical' : 'warning', relatedEntityId: item._id, dedupeKey: `expiry:${item._id}:${dateInFarmZone(item.expiryDate)}` });
  }
}

async function checkSensorHeartbeat() {
  const cutoff = new Date(Date.now() - offlineMinutes * 60_000);
  const devices = await IoTDevice.find({ status: { $ne: 'disabled' }, $or: [{ lastHeartbeat: { $lt: cutoff } }, { lastHeartbeat: null, createdAt: { $lt: cutoff } }] }).select('_id owner deviceName lastHeartbeat createdAt');
  const offlineIds = devices.map(device => device._id);
  await IoTDevice.updateMany({ _id: { $in: offlineIds }, status: { $ne: 'disabled' } }, { $set: { status: 'offline' } });
  for (const device of devices) await upsertNotification({ user: device.owner, title: 'Sensor offline', message: `${device.deviceName} has not sent a reading for more than ${offlineMinutes} minutes. Check its power and Wi-Fi connection.`, type: 'sensor_offline', severity: 'warning', relatedEntityId: device._id, dedupeKey: `sensor-offline:${device._id}` });
  const online = await IoTDevice.find({ status: 'online', lastHeartbeat: { $gte: cutoff } }).select('_id');
  if (online.length) await Notification.deleteMany({ dedupeKey: { $in: online.map(device => `sensor-offline:${device._id}`) } });
}

async function checkMissingRecords() {
  const today = dateInFarmZone(new Date());
  const start = new Date(`${today}T00:00:00.000Z`), end = new Date(start.getTime() + 86_400_000);
  const batches = await Batch.find({ status: 'Active' }).select('_id owner batchId name');
  for (const batch of batches) {
    const exists = await DailyRecord.exists({ batch: batch._id, recordDate: { $gte: start, $lt: end } });
    if (!exists) await upsertNotification({ user: batch.owner, title: 'Daily farm record missing', message: `No daily record has been added for ${batch.name} (${batch.batchId}) today.`, type: 'missing_record', severity: 'info', relatedEntityId: batch._id, dedupeKey: `missing-record:${batch._id}:${today}` });
  }
}

export function startScheduledJobs() {
  cron.schedule('*/15 * * * *', () => checkExpiry().catch(error => console.error('Medicine expiry check failed:', error.message)));
  cron.schedule('*/5 * * * *', () => checkSensorHeartbeat().catch(error => console.error('Sensor heartbeat check failed:', error.message)));
  cron.schedule('15 20 * * *', () => checkMissingRecords().catch(error => console.error('Missing-record check failed:', error.message)), { timezone });
  console.info(`Scheduled farm alert checks started (farm timezone: ${timezone}).`);
}
