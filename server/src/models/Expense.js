import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
  category: { type: String, enum: ['Electricity', 'Labour', 'Maintenance', 'Cleaning', 'Disinfection', 'Other'], required: true, index: true },
  amount: { type: Number, required: true, min: 0.01 }, date: { type: Date, required: true, index: true },
  description: { type: String, trim: true, maxlength: 2000, default: '' }, paymentMethod: { type: String, trim: true, maxlength: 60, default: '' }
}, { timestamps: true });
schema.index({ owner: 1, date: -1 });
export default mongoose.model('Expense', schema);
