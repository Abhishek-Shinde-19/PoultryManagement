import mongoose from 'mongoose';
const profileSchema = new mongoose.Schema({
  minBirdAgeDays: { type: Number, required: true, min: 0 }, maxBirdAgeDays: { type: Number, required: true, min: 1 },
  temperatureMinC: { type: Number, required: true, min: -10, max: 60 }, temperatureMaxC: { type: Number, required: true, min: -10, max: 60 },
  humidityMinPercent: { type: Number, required: true, min: 0, max: 100 }, humidityMaxPercent: { type: Number, required: true, min: 0, max: 100 }, guidanceLabel: { type: String, required: true, trim: true, maxlength: 120 }
}, { _id: false });
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, shed: { type: mongoose.Schema.Types.ObjectId, ref: 'Shed', required: true },
  deviceName: { type: String, required: true, trim: true, maxlength: 120 }, tokenHash: { type: String, required: true, select: false },
  status: { type: String, enum: ['online', 'offline', 'disabled'], default: 'offline', index: true },
  lastHeartbeat: { type: Date }, installationInfo: { type: String, trim: true, maxlength: 1000, default: '' },
  thresholdProfiles: { type: [profileSchema], required: true, validate: v => v.length > 0 }
}, { timestamps: true });
schema.index({ owner: 1, shed: 1 });
export default mongoose.model('IoTDevice', schema);
