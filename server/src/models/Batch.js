import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  shed: { type: mongoose.Schema.Types.ObjectId, ref: 'Shed', required: true },
  batchId: { type: String, required: true, trim: true, uppercase: true, maxlength: 50 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  contractingCompany: { type: String, trim: true, maxlength: 150, default: '' },
  placementDate: { type: Date, required: true },
  initialBirds: { type: Number, required: true, min: 1 },
  cumulativeMortality: { type: Number, min: 0, default: 0 },
  expectedCompletionDate: { type: Date },
  actualCompletionDate: { type: Date },
  status: { type: String, enum: ['Planned', 'Active', 'Completed', 'Cancelled'], default: 'Planned', index: true },
  notes: { type: String, trim: true, maxlength: 2000, default: '' }
}, { timestamps: true });
batchSchema.index({ owner: 1, batchId: 1 }, { unique: true });
batchSchema.index({ shed: 1 }, { unique: true, partialFilterExpression: { status: 'Active' } });
export default mongoose.model('Batch', batchSchema);
