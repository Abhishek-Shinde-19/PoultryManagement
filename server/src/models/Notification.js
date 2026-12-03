import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  type: { type: String, enum: ['low_inventory', 'medicine_expiry', 'temperature', 'humidity', 'sensor_offline', 'missing_record', 'batch', 'inventory', 'community'], required: true },
  severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
  relatedEntityId: { type: mongoose.Schema.Types.ObjectId }, isRead: { type: Boolean, default: false, index: true },
  dedupeKey: { type: String, default: undefined }, expiresAt: { type: Date }
}, { timestamps: true });
schema.index({ user: 1, createdAt: -1 });
schema.index({ dedupeKey: 1 }, { unique: true, sparse: true });
export default mongoose.model('Notification', schema);
