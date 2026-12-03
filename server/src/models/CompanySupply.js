import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
  companyName: { type: String, trim: true, required: true, maxlength: 150 },
  supplyType: { type: String, enum: ['Chicks', 'Feed', 'Medicines', 'Other'], required: true },
  itemName: { type: String, trim: true, required: true, maxlength: 150 },
  quantity: { type: Number, required: true, min: 0.001 },
  unit: { type: String, trim: true, required: true, maxlength: 30 },
  dateReceived: { type: Date, required: true }, notes: { type: String, trim: true, maxlength: 1500, default: '' }
}, { timestamps: true });
schema.index({ owner: 1, dateReceived: -1 });
export default mongoose.model('CompanySupply', schema);
