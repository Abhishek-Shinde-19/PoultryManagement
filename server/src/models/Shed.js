import mongoose from 'mongoose';

const shedSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  identificationNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 50 },
  type: { type: String, enum: ['Open', 'EC'], required: true },
  capacity: { type: Number, required: true, min: 1 },
  location: { type: String, trim: true, maxlength: 200, default: '' },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
  status: { type: String, enum: ['Active', 'Maintenance', 'Inactive'], default: 'Active' }
}, { timestamps: true });
shedSchema.index({ owner: 1, identificationNumber: 1 }, { unique: true });
export default mongoose.model('Shed', shedSchema);
