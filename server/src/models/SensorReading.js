import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'IoTDevice', required: true },
  shed: { type: mongoose.Schema.Types.ObjectId, ref: 'Shed', required: true },
  temperatureC: { type: Number, required: true, min: -10, max: 60 }, humidityPercent: { type: Number, required: true, min: 0, max: 100 },
  timestamp: { type: Date, required: true, index: true },
  source: { type: String, enum: ['hardware', 'simulated'], required: true }, simulated: { type: Boolean, default: false }
}, { timestamps: true });
schema.index({ shed: 1, timestamp: -1 });
schema.index({ device: 1, timestamp: -1 });
export default mongoose.model('SensorReading', schema);
