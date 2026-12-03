import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  itemName: { type: String, trim: true, required: true, maxlength: 150 },
  sku: { type: String, trim: true, uppercase: true, maxlength: 60, default: '' },
  category: { type: String, enum: ['Medicines', 'Disinfectants', 'Cleaning materials', 'Protective equipment', 'Farm equipment', 'Other'], required: true, index: true },
  description: { type: String, trim: true, maxlength: 1500, default: '' },
  unit: { type: String, trim: true, required: true, maxlength: 30 },
  currentQuantity: { type: Number, min: 0, default: 0 },
  minimumStockQuantity: { type: Number, min: 0, default: 0 },
  expiryDate: { type: Date }, supplier: { type: String, trim: true, maxlength: 150, default: '' },
  stockSource: { type: String, enum: ['Company supplied', 'Farmer purchased', 'Other'], required: true },
  archived: { type: Boolean, default: false, index: true }
}, { timestamps: true });
schema.index({ owner: 1, sku: 1 }, { unique: true, partialFilterExpression: { sku: { $gt: '' } } });
export default mongoose.model('InventoryItem', schema);
