import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import KnowledgeArticle from '../models/KnowledgeArticle.js';

const router = Router();
const categories = ['Poultry Farming Basics', 'Open vs EC Farming', 'Shed Management', 'Feed and Water Management', 'Bird Health', 'Biosecurity', 'Farm Equipment'];
router.get('/', async (req, res, next) => {
  try {
    const query = { status: 'published' };
    if (categories.includes(req.query.category)) query.category = req.query.category;
    if (req.query.search) query.$text = { $search: String(req.query.search).slice(0, 100) };
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const [data, total] = await Promise.all([KnowledgeArticle.find(query).populate('author', 'name').sort({ publishedAt: -1 }).skip((page - 1) * limit).limit(limit), KnowledgeArticle.countDocuments(query)]);
    res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});
router.get('/admin', authenticate, authorize('super_admin'), async (req, res, next) => {
  try { const articles = await KnowledgeArticle.find({}).populate('author', 'name').sort({ updatedAt: -1 }).limit(300); res.json({ data: articles }); }
  catch (error) { next(error); }
});
router.get('/:slug', async (req, res, next) => {
  try { const article = await KnowledgeArticle.findOne({ slug: req.params.slug, status: 'published' }).populate('author', 'name'); if (!article) return res.status(404).json({ error: { code: 'ARTICLE_NOT_FOUND', message: 'Article not found.' } }); res.json({ data: article }); }
  catch (error) { next(error); }
});
router.post('/admin', authenticate, authorize('super_admin'), async (req, res, next) => {
  try {
    const data = { ...req.body, author: req.user._id };
    if (!data.title || !data.slug || !data.summary || !data.content || !categories.includes(data.category)) return res.status(400).json({ error: { code: 'INVALID_ARTICLE', message: 'Title, unique slug, summary, content and a valid category are required.' } });
    if (data.status === 'published') data.publishedAt = new Date();
    const article = await KnowledgeArticle.create(data); res.status(201).json({ data: article });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ error: { code: 'SLUG_IN_USE', message: 'That article URL is already in use.' } }); next(error); }
});
router.patch('/admin/:id', authenticate, authorize('super_admin'), async (req, res, next) => {
  try {
    const fields = ['title', 'slug', 'summary', 'content', 'category', 'imageUrl', 'videoUrl', 'status'];
    const patch = Object.fromEntries(fields.filter(field => req.body[field] !== undefined).map(field => [field, req.body[field]]));
    if (patch.status === 'published') patch.publishedAt = new Date();
    const article = await KnowledgeArticle.findByIdAndUpdate(req.params.id, patch, { new: true, runValidators: true });
    if (!article) return res.status(404).json({ error: { code: 'ARTICLE_NOT_FOUND', message: 'Article not found.' } });
    res.json({ data: article });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ error: { code: 'SLUG_IN_USE', message: 'That article URL is already in use.' } }); next(error); }
});
router.delete('/admin/:id', authenticate, authorize('super_admin'), async (req, res, next) => {
  try { const article = await KnowledgeArticle.findByIdAndDelete(req.params.id); if (!article) return res.status(404).json({ error: { code: 'ARTICLE_NOT_FOUND', message: 'Article not found.' } }); res.status(204).end(); }
  catch (error) { next(error); }
});
export default router;
