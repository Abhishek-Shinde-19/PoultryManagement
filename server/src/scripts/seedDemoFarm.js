import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import User from '../models/User.js';
import Shed from '../models/Shed.js';
import Batch from '../models/Batch.js';
import DailyRecord from '../models/DailyRecord.js';
import CompanySupply from '../models/CompanySupply.js';
import InventoryItem from '../models/InventoryItem.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import Expense from '../models/Expense.js';
import IoTDevice from '../models/IoTDevice.js';
import SensorReading from '../models/SensorReading.js';
import Notification from '../models/Notification.js';

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });

const ownerEmail = process.env.DEMO_FARM_OWNER_EMAIL || 'abhi@example.com';
const day = value => new Date(`${value}T12:00:00+05:30`);

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured in the project .env file.');
  await mongoose.connect(process.env.MONGODB_URI);
  const owner = await User.findOne({ email: ownerEmail.toLowerCase(), role: 'farm_owner', status: 'active' });
  if (!owner) throw new Error(`No active farm owner account found for ${ownerEmail}.`);
  if (await Batch.exists({ owner: owner._id, batchId: 'DEMO-2026-001' })) {
    console.info('Demo farm data already exists. No changes made.');
    return;
  }
  const orphanShed = await Shed.findOne({ owner: owner._id, identificationNumber: 'DEMO-SHED-01' });
  if (orphanShed) {
    if (await Batch.exists({ owner: owner._id, shed: orphanShed._id })) throw new Error('A demo shed already has a batch but the demo batch ID is missing. No changes made.');
    await Shed.deleteOne({ _id: orphanShed._id, owner: owner._id });
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const [shed] = await Shed.create([{ owner: owner._id, name: 'Sample Open Shed', identificationNumber: 'DEMO-SHED-01', type: 'Open', capacity: 2500, location: 'Demo location', description: 'Sample data only. Replace with your real farm details.' }], { session, ordered: true });
      const [batch] = await Batch.create([{ owner: owner._id, shed: shed._id, batchId: 'DEMO-2026-001', name: 'Sample December flock', contractingCompany: 'Sample Contracting Co.', placementDate: day('2026-11-20'), expectedCompletionDate: day('2026-12-25'), initialBirds: 1000, cumulativeMortality: 5, status: 'Active', notes: 'DEMO DATA. Figures are illustrative and are not farm performance.' }], { session, ordered: true });

      const records = [
        { recordDate: day('2026-12-02'), feedBags: 1.4, feedKilograms: 70, mortality: 2, waterLitres: 120, temperatureC: 29, humidityPercent: 65, averageBirdWeightKg: 0.45 },
        { recordDate: day('2026-12-03'), feedBags: 1.8, feedKilograms: 90, mortality: 1, waterLitres: 140, temperatureC: 28.5, humidityPercent: 64, averageBirdWeightKg: 0.52 },
        { recordDate: day('2026-12-04'), feedBags: 2.1, feedKilograms: 105, mortality: 2, waterLitres: 160, temperatureC: 28, humidityPercent: 62, averageBirdWeightKg: 0.6 }
      ];
      await DailyRecord.create(records.map(values => ({ owner: owner._id, batch: batch._id, createdBy: owner._id, environmentSource: 'manual', remarks: 'SAMPLE DATA. Replace with actual daily readings.', ...values })), { session, ordered: true });

      await CompanySupply.create([{ owner: owner._id, batch: batch._id, companyName: 'Sample Contracting Co.', supplyType: 'Feed', itemName: 'Sample starter feed', quantity: 500, unit: 'kg', dateReceived: day('2026-11-20'), notes: 'Demo receipt only.' }], { session, ordered: true });
      const [item] = await InventoryItem.create([{ owner: owner._id, itemName: 'Sample vitamin supplement', sku: 'DEMO-MED-001', category: 'Medicines', description: 'Sample item. Not a veterinary recommendation.', unit: 'bottles', currentQuantity: 8, minimumStockQuantity: 3, expiryDate: day('2027-04-01'), supplier: 'Sample supplier', stockSource: 'Farmer purchased' }], { session, ordered: true });
      await InventoryTransaction.create([{ owner: owner._id, item: item._id, transactionType: 'STOCK_IN', quantity: 8, delta: 8, balanceAfter: 8, date: day('2026-12-02'), user: owner._id, batch: batch._id, reason: 'DEMO DATA: opening stock for sample presentation.' }], { session, ordered: true });
      await Expense.create([{ owner: owner._id, batch: batch._id, category: 'Electricity', amount: 5200, date: day('2026-12-04'), description: 'Sample expense only. No real payment recorded.', paymentMethod: 'Demo' }], { session, ordered: true });

      const tokenSeed = randomBytes(32).toString('base64url');
      const [device] = await IoTDevice.create([{ owner: owner._id, shed: shed._id, deviceName: 'DEMO Sensor 01', tokenHash: createHash('sha256').update(tokenSeed).digest('hex'), status: 'online', lastHeartbeat: day('2026-12-04'), installationInfo: 'Demo only. No physical sensor is connected.', thresholdProfiles: [{ minBirdAgeDays: 0, maxBirdAgeDays: 36, temperatureMinC: 20, temperatureMaxC: 35, humidityMinPercent: 35, humidityMaxPercent: 85, guidanceLabel: 'Demo display limits only. Not farm guidance.' }] }], { session, ordered: true });
      await SensorReading.create([{ owner: owner._id, device: device._id, shed: shed._id, temperatureC: 28.2, humidityPercent: 63, timestamp: day('2026-12-04'), source: 'simulated', simulated: true }], { session, ordered: true });
      await Notification.create([{ user: owner._id, title: '[SAMPLE] Daily record saved', message: 'This is a sample notification for the demo account.', type: 'batch', severity: 'info', relatedEntityId: batch._id, dedupeKey: `demo-sample:${owner._id}` }], { session, ordered: true });
    });
    console.info('Added clearly labeled demo farm data for the selected farm owner.');
  } finally {
    await session.endSession();
  }
}

seed().catch(error => { console.error(`Demo data was not added: ${error.message}`); process.exitCode = 1; }).finally(() => mongoose.disconnect());
