import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 220 }, slug: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 240 },
  summary: { type: String, required: true, trim: true, maxlength: 500 }, content: { type: String, required: true, trim: true, maxlength: 30000 },
  category: { type: String, enum: ['Poultry Farming Basics', 'Open vs EC Farming', 'Shed Management', 'Feed and Water Management', 'Bird Health', 'Biosecurity', 'Farm Equipment'], required: true, index: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, imageUrl: { type: String, trim: true, maxlength: 1000, default: '' }, videoUrl: { type: String, trim: true, maxlength: 1000, default: '' },
  status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true }, publishedAt: { type: Date }
}, { timestamps: true });
schema.index({ status: 1, publishedAt: -1 }); schema.index({ title: 'text', summary: 'text', content: 'text' });
export default mongoose.model('KnowledgeArticle', schema);
