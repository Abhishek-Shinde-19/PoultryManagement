import mongoose from 'mongoose';

const dailyRecordSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
  recordDate: { type: Date, required: true },
  feedBags: { type: Number, min: 0, default: 0 },
  feedKilograms: { type: Number, min: 0, default: 0 },
  mortality: { type: Number, min: 0, default: 0 },
  waterLitres: { type: Number, min: 0, default: 0 },
  temperatureC: { type: Number, min: -10, max: 60 },
  humidityPercent: { type: Number, min: 0, max: 100 },
  averageBirdWeightKg: { type: Number, min: 0 },
  environmentSource: { type: String, enum: ['manual', 'iot'], default: 'manual' },
  remarks: { type: String, trim: true, maxlength: 2000, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
dailyRecordSchema.index({ batch: 1, recordDate: 1 }, { unique: true });
dailyRecordSchema.index({ owner: 1, recordDate: -1 });
export default mongoose.model('DailyRecord', dailyRecordSchema);
