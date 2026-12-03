import { Router } from 'express';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import IoTDevice from '../models/IoTDevice.js';
import SensorReading from '../models/SensorReading.js';
import Shed from '../models/Shed.js';
import Batch from '../models/Batch.js';
import Notification from '../models/Notification.js';
import { upsertNotification } from '../services/notifications.js';
import { emitToUser } from '../sockets/index.js';

const router = Router();
const ingestionLimiter = rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false });
const hash = value => createHash('sha256').update(value).digest('hex');
const equal = (a, b) => { const left = Buffer.from(a || ''), right = Buffer.from(b || ''); return left.length === right.length && timingSafeEqual(left, right); };
const validProfiles = profiles => Array.isArray(profiles) && profiles.length > 0 && profiles.every((p, i) => Number.isFinite(Number(p.minBirdAgeDays)) && Number.isFinite(Number(p.maxBirdAgeDays)) && Number.isFinite(Number(p.temperatureMinC)) && Number.isFinite(Number(p.temperatureMaxC)) && Number.isFinite(Number(p.humidityMinPercent)) && Number.isFinite(Number(p.humidityMaxPercent)) && p.maxBirdAgeDays > p.minBirdAgeDays && p.temperatureMaxC > p.temperatureMinC && p.humidityMaxPercent > p.humidityMinPercent && p.guidanceLabel && (!i || Number(p.minBirdAgeDays) >= Number(profiles[i - 1].maxBirdAgeDays)));

router.post('/devices', authenticate, requireFarmOwner, async (req, res, next) => {
  try {
    const shed = await Shed.findOne({ _id: req.body.shedId, owner: req.user._id });
    if (!shed || !String(req.body.deviceName || '').trim() || !validProfiles(req.body.thresholdProfiles)) return res.status(400).json({ error: { code: 'INVALID_DEVICE', message: 'Choose an authorized shed, device name, and age-based threshold profiles from farm guidance.' } });
    const token = randomBytes(32).toString('base64url');
    const device = await IoTDevice.create({ owner: req.user._id, shed: shed._id, deviceName: String(req.body.deviceName).trim(), tokenHash: hash(token), installationInfo: req.body.installationInfo || '', thresholdProfiles: req.body.thresholdProfiles });
    res.status(201).json({ data: { device: device.toObject({ transform: (doc, ret) => { delete ret.tokenHash; return ret; } }), deviceToken: token, note: 'Copy this device token into the ESP32 securely. It is shown once and cannot be retrieved.' } });
  } catch (error) { next(error); }
});

router.get('/devices', authenticate, requireFarmOwner, async (req, res, next) => {
  try { const devices = await IoTDevice.find({ owner: req.user._id }).select('-tokenHash').populate('shed', 'name identificationNumber type').sort({ createdAt: -1 }); res.json({ data: devices }); }
  catch (error) { next(error); }
});

router.patch('/devices/:id', authenticate, requireFarmOwner, async (req, res, next) => {
  try {
    const allowed = ['deviceName', 'installationInfo', 'thresholdProfiles', 'status'];
    const data = Object.fromEntries(allowed.filter(key => req.body[key] !== undefined).map(key => [key, req.body[key]]));
    if (data.thresholdProfiles && !validProfiles(data.thresholdProfiles)) return res.status(400).json({ error: { code: 'INVALID_THRESHOLDS', message: 'Threshold profiles must use increasing age ranges and farm guidance values.' } });
    const device = await IoTDevice.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, data, { new: true, runValidators: true }).select('-tokenHash');
    if (!device) return res.status(404).json({ error: { code: 'DEVICE_NOT_FOUND', message: 'Sensor device not found.' } });
    res.json({ data: device });
  } catch (error) { next(error); }
});

async function storeReading(device, body, source) {
  const temperatureC = Number(body.temperatureC), humidityPercent = Number(body.humidityPercent), timestamp = body.timestamp ? new Date(body.timestamp) : new Date();
  if (!Number.isFinite(temperatureC) || temperatureC < -10 || temperatureC > 60 || !Number.isFinite(humidityPercent) || humidityPercent < 0 || humidityPercent > 100 || Number.isNaN(timestamp.valueOf()) || Math.abs(Date.now() - timestamp.valueOf()) > 5 * 60_000) return { error: 'Provide valid temperature, humidity and a timestamp within five minutes.' };
  const reading = await SensorReading.create({ owner: device.owner, device: device._id, shed: device.shed, temperatureC, humidityPercent, timestamp, source, simulated: source === 'simulated' });
  await IoTDevice.updateOne({ _id: device._id }, { $set: { lastHeartbeat: new Date(), status: 'online' } });
  emitToUser(device.owner, 'sensor:reading', { reading: reading.toObject(), deviceId: String(device._id) });
  const activeBatch = await Batch.findOne({ owner: device.owner, shed: device.shed, status: 'Active' }).select('placementDate');
  const birdAgeDays = activeBatch ? Math.max(0, Math.floor((timestamp - activeBatch.placementDate) / 86_400_000)) : null;
  const activeProfile = birdAgeDays === null ? null : device.thresholdProfiles.find(p => birdAgeDays >= p.minBirdAgeDays && birdAgeDays < p.maxBirdAgeDays);
  if (activeProfile) {
    try {
      const warnings = [];
      if (temperatureC < activeProfile.temperatureMinC || temperatureC > activeProfile.temperatureMaxC) warnings.push(['temperature', 'Temperature', temperatureC, '°C']);
      if (humidityPercent < activeProfile.humidityMinPercent || humidityPercent > activeProfile.humidityMaxPercent) warnings.push(['humidity', 'Humidity', humidityPercent, '%']);
      for (const [type, label, value, unit] of warnings) {
        const key = `sensor:${device._id}:${type}`;
        await upsertNotification({ user: device.owner, title: `${label} outside configured range`, message: `${label} is ${value}${unit}, outside the ${activeProfile.guidanceLabel} range configured for this device.`, type, severity: 'warning', relatedEntityId: device._id, dedupeKey: key });
      }
      if (!warnings.some(([type]) => type === 'temperature')) await Notification.deleteOne({ dedupeKey: `sensor:${device._id}:temperature` });
      if (!warnings.some(([type]) => type === 'humidity')) await Notification.deleteOne({ dedupeKey: `sensor:${device._id}:humidity` });
    } catch (error) { console.error('Sensor alert update failed:', error.message); }
  }
  return { reading };
}

router.post('/devices/:id/readings', ingestionLimiter, async (req, res, next) => {
  try {
    const token = req.get('x-device-token') || '';
    const device = await IoTDevice.findOne({ _id: req.params.id, status: { $ne: 'disabled' } }).select('+tokenHash');
    if (!device || !equal(hash(token), device.tokenHash)) return res.status(401).json({ error: { code: 'INVALID_DEVICE_CREDENTIALS', message: 'Device authentication failed.' } });
    const result = await storeReading(device, req.body, 'hardware');
    if (result.error) return res.status(400).json({ error: { code: 'INVALID_READING', message: result.error } });
    res.status(201).json({ data: { id: result.reading.id, receivedAt: result.reading.timestamp, source: 'hardware' } });
  } catch (error) { next(error); }
});

router.post('/simulated-readings', authenticate, requireFarmOwner, async (req, res, next) => {
  try {
    const device = await IoTDevice.findOne({ _id: req.body.deviceId, owner: req.user._id, status: { $ne: 'disabled' } });
    if (!device) return res.status(404).json({ error: { code: 'DEVICE_NOT_FOUND', message: 'Sensor device not found.' } });
    const result = await storeReading(device, req.body, 'simulated');
    if (result.error) return res.status(400).json({ error: { code: 'INVALID_READING', message: result.error } });
    res.status(201).json({ data: { id: result.reading.id, timestamp: result.reading.timestamp, source: 'simulated', simulated: true } });
  } catch (error) { next(error); }
});

router.get('/readings', authenticate, requireFarmOwner, async (req, res, next) => {
  try {
    const query = { owner: req.user._id };
    if (req.query.shedId) query.shed = req.query.shedId;
    if (req.query.deviceId) query.device = req.query.deviceId;
    if (req.query.from || req.query.to) { query.timestamp = {}; if (req.query.from) query.timestamp.$gte = new Date(req.query.from); if (req.query.to) query.timestamp.$lte = new Date(req.query.to); }
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(500, Math.max(1, Number.parseInt(req.query.limit, 10) || 100));
    const [data, total] = await Promise.all([SensorReading.find(query).sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit), SensorReading.countDocuments(query)]);
    const latest = await SensorReading.findOne({ owner: req.user._id, ...(req.query.shedId ? { shed: req.query.shedId } : {}) }).sort({ timestamp: -1 });
    res.json({ data, latest, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

export default router;
