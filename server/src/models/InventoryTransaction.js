import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true, index: true },
  transactionType: { type: String, enum: ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'], required: true },
  quantity: { type: Number, required: true, min: 0.001 },
  delta: { type: Number, required: true },
  balanceAfter: { type: Number, required: true, min: 0 },
  date: { type: Date, required: true }, user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }, reason: { type: String, trim: true, required: true, maxlength: 1000 }
}, { timestamps: true });
schema.index({ owner: 1, date: -1, _id: -1 });
export default mongoose.model('InventoryTransaction', schema);
