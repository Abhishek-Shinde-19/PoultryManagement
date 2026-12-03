import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { fileTypeFromBuffer } from 'file-type';
import { rateLimit } from 'express-rate-limit';
import { authenticate, optionalAuthenticate, authorize } from '../middleware/auth.js';
import User from '../models/User.js';
import FarmerPost from '../models/FarmerPost.js';
import Comment from '../models/Comment.js';
import Like from '../models/Like.js';
import Follow from '../models/Follow.js';
import Report from '../models/Report.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 }, fileFilter: (req, file, done) => done(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) });
const categories = ['Open Poultry Farming', 'EC Poultry Farming', 'Feed Management', 'Bird Health', 'Farm Equipment', 'Farm Management', 'Business and Government Schemes'];
const createLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });

router.patch('/profile', authenticate, async (req, res, next) => {
  try {
    const allowed = ['farmName', 'district', 'state', 'farmingType', 'experienceYears', 'farmCapacity', 'pictureUrl'];
    const profile = Object.fromEntries(allowed.filter(key => req.body[key] !== undefined).map(key => [key, req.body[key]]));
    const user = await User.findByIdAndUpdate(req.user._id, { $set: Object.fromEntries(Object.entries(profile).map(([key, value]) => [`profile.${key}`, value])) }, { new: true, runValidators: true }).select('name email role profile');
    res.json({ data: user });
  } catch (error) { next(error); }
});

router.post('/uploads', authenticate, createLimit, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: { code: 'INVALID_IMAGE', message: 'Upload a JPEG, PNG or WebP image under 5 MB.' } });
  const actualType = await fileTypeFromBuffer(req.file.buffer);
  if (!actualType || !['image/jpeg', 'image/png', 'image/webp'].includes(actualType.mime) || actualType.mime !== req.file.mimetype) return res.status(400).json({ error: { code: 'INVALID_IMAGE', message: 'The file contents do not match an allowed image type.' } });
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return res.status(503).json({ error: { code: 'UPLOADS_UNAVAILABLE', message: 'Image uploads are not configured yet.' } });
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
  try {
    const imageUrl = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: 'shivratna/community', resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp'], transformation: [{ width: 1800, height: 1800, crop: 'limit' }] }, (error, result) => error ? reject(error) : resolve(result.secure_url));
      stream.end(req.file.buffer);
    });
    res.status(201).json({ data: { imageUrl } });
  } catch { res.status(502).json({ error: { code: 'UPLOAD_FAILED', message: 'The image could not be uploaded. Try again later.' } }); }
});

router.get('/posts', optionalAuthenticate, async (req, res, next) => {
  try {
    const query = { moderationStatus: 'published' };
    if (categories.includes(req.query.category)) query.category = req.query.category;
    if (req.query.search) query.$text = { $search: String(req.query.search).slice(0, 100) };
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const posts = await FarmerPost.find(query).populate('author', 'name profile.pictureUrl profile.farmName profile.district profile.state profile.farmingType').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
    const total = await FarmerPost.countDocuments(query);
    const ids = posts.map(post => post._id);
    const [liked, following] = req.user ? await Promise.all([Like.find({ user: req.user._id, post: { $in: ids } }).distinct('post'), Follow.find({ follower: req.user._id }).distinct('following')]) : [[], []];
    const likedIds = new Set(liked.map(String)), followingIds = new Set(following.map(String));
    res.json({ data: posts.map(post => ({ ...post.toObject(), likedByMe: likedIds.has(String(post._id)), followingAuthor: followingIds.has(String(post.author?._id || post.author)), guidanceNote: 'Community posts are shared experiences, not verified veterinary advice.' })), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.get('/farmers/:id', async (req, res, next) => {
  try {
    const farmer = await User.findOne({ _id: req.params.id, status: 'active' }).select('name role profile createdAt');
    if (!farmer) return res.status(404).json({ error: { code: 'FARMER_NOT_FOUND', message: 'Farmer profile not found.' } });
    const [followers, following, postCount] = await Promise.all([Follow.countDocuments({ following: farmer._id }), Follow.countDocuments({ follower: farmer._id }), FarmerPost.countDocuments({ author: farmer._id, moderationStatus: 'published' })]);
    res.json({ data: { ...farmer.toObject(), followers, following, postCount } });
  } catch (error) { next(error); }
});

router.post('/posts', authenticate, createLimit, async (req, res, next) => {
  try {
    const content = String(req.body.content || '').trim();
    if (content.length < 2 || content.length > 5000 || !categories.includes(req.body.category)) return res.status(400).json({ error: { code: 'INVALID_POST', message: 'Provide post text and a valid community category.' } });
    const post = await FarmerPost.create({ author: req.user._id, content, category: req.body.category, imageUrl: String(req.body.imageUrl || '').slice(0, 1000) });
    res.status(201).json({ data: post });
  } catch (error) { next(error); }
});

router.patch('/posts/:id', authenticate, async (req, res, next) => {
  try {
    const data = {};
    if (req.body.content !== undefined) { data.content = String(req.body.content).trim(); if (data.content.length < 2 || data.content.length > 5000) return res.status(400).json({ error: { code: 'INVALID_POST', message: 'Post text must be 2 to 5000 characters.' } }); }
    if (req.body.category !== undefined) { if (!categories.includes(req.body.category)) return res.status(400).json({ error: { code: 'INVALID_CATEGORY', message: 'Choose a valid community category.' } }); data.category = req.body.category; }
    if (req.body.imageUrl !== undefined) data.imageUrl = String(req.body.imageUrl).slice(0, 1000);
    const filter = req.user.role === 'super_admin' ? { _id: req.params.id } : { _id: req.params.id, author: req.user._id };
    const post = await FarmerPost.findOneAndUpdate(filter, data, { new: true, runValidators: true });
    if (!post) return res.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Post not found or not owned by you.' } });
    res.json({ data: post });
  } catch (error) { next(error); }
});

router.delete('/posts/:id', authenticate, async (req, res, next) => {
  try {
    const filter = req.user.role === 'super_admin' ? { _id: req.params.id } : { _id: req.params.id, author: req.user._id };
    const post = await FarmerPost.findOneAndUpdate(filter, { $set: { moderationStatus: 'removed' } }, { new: true });
    if (!post) return res.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Post not found or not owned by you.' } });
    res.json({ data: { removed: true } });
  } catch (error) { next(error); }
});

router.put('/posts/:id/like', authenticate, async (req, res, next) => {
  try {
    const post = await FarmerPost.findOne({ _id: req.params.id, moderationStatus: 'published' });
    if (!post) return res.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Post not found.' } });
    try { await Like.create({ post: post._id, user: req.user._id }); await FarmerPost.updateOne({ _id: post._id }, { $inc: { likesCount: 1 } }); } catch (error) { if (error.code !== 11000) throw error; }
    res.json({ data: { liked: true } });
  } catch (error) { next(error); }
});
router.delete('/posts/:id/like', authenticate, async (req, res, next) => {
  try {
    const like = await Like.findOneAndDelete({ post: req.params.id, user: req.user._id });
    if (like) await FarmerPost.updateOne({ _id: like.post, likesCount: { $gt: 0 } }, { $inc: { likesCount: -1 } });
    res.json({ data: { liked: false } });
  } catch (error) { next(error); }
});

router.get('/posts/:id/comments', async (req, res, next) => {
  try {
    if (!await FarmerPost.exists({ _id: req.params.id, moderationStatus: 'published' })) return res.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Post not found.' } });
    const comments = await Comment.find({ post: req.params.id }).populate('author', 'name profile.farmName').sort({ createdAt: 1 }).limit(200);
    res.json({ data: comments });
  } catch (error) { next(error); }
});
router.post('/posts/:id/comments', authenticate, createLimit, async (req, res, next) => {
  try {
    const content = String(req.body.content || '').trim();
    if (content.length < 1 || content.length > 2000) return res.status(400).json({ error: { code: 'INVALID_COMMENT', message: 'Comment must be 1 to 2000 characters.' } });
    const post = await FarmerPost.findOneAndUpdate({ _id: req.params.id, moderationStatus: 'published' }, { $inc: { commentsCount: 1 } }, { new: true });
    if (!post) return res.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Post not found.' } });
    try { const comment = await Comment.create({ post: post._id, author: req.user._id, content }); return res.status(201).json({ data: comment }); }
    catch (error) { await FarmerPost.updateOne({ _id: post._id }, { $inc: { commentsCount: -1 } }); throw error; }
  } catch (error) { next(error); }
});
router.delete('/comments/:id', authenticate, async (req, res, next) => {
  try {
    const filter = req.user.role === 'super_admin' ? { _id: req.params.id } : { _id: req.params.id, author: req.user._id };
    const comment = await Comment.findOneAndDelete(filter);
    if (!comment) return res.status(404).json({ error: { code: 'COMMENT_NOT_FOUND', message: 'Comment not found or not owned by you.' } });
    await FarmerPost.updateOne({ _id: comment.post, commentsCount: { $gt: 0 } }, { $inc: { commentsCount: -1 } });
    res.status(204).end();
  } catch (error) { next(error); }
});

router.put('/farmers/:id/follow', authenticate, async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: { code: 'CANNOT_FOLLOW_SELF', message: 'You cannot follow your own profile.' } });
    if (!await User.exists({ _id: req.params.id, status: 'active' })) return res.status(404).json({ error: { code: 'FARMER_NOT_FOUND', message: 'Farmer not found.' } });
    try { await Follow.create({ follower: req.user._id, following: req.params.id }); } catch (error) { if (error.code !== 11000) throw error; }
    res.json({ data: { following: true } });
  } catch (error) { next(error); }
});
router.delete('/farmers/:id/follow', authenticate, async (req, res, next) => {
  try { await Follow.deleteOne({ follower: req.user._id, following: req.params.id }); res.json({ data: { following: false } }); }
  catch (error) { next(error); }
});

router.post('/posts/:id/reports', authenticate, async (req, res, next) => {
  try {
    if (!['spam', 'misinformation', 'abuse', 'unsafe_advice', 'other'].includes(req.body.reason)) return res.status(400).json({ error: { code: 'INVALID_REPORT', message: 'Choose a report reason.' } });
    if (!await FarmerPost.exists({ _id: req.params.id })) return res.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Post not found.' } });
    await Report.create({ post: req.params.id, reporter: req.user._id, reason: req.body.reason, details: String(req.body.details || '').slice(0, 1000) });
    res.status(201).json({ data: { reported: true } });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ error: { code: 'ALREADY_REPORTED', message: 'You have already reported this post.' } }); next(error); }
});

router.get('/admin/reports', authenticate, authorize('super_admin'), async (req, res, next) => {
  try { const reports = await Report.find({ status: req.query.status === 'reviewed' ? 'reviewed' : 'pending' }).populate('post').populate('reporter', 'name email').sort({ createdAt: -1 }).limit(200); res.json({ data: reports }); }
  catch (error) { next(error); }
});
router.get('/admin/posts', authenticate, authorize('super_admin'), async (req, res, next) => {
  try { const posts = await FarmerPost.find({ moderationStatus: { $in: ['review', 'published'] } }).populate('author', 'name email').sort({ createdAt: -1 }).limit(200); res.json({ data: posts }); }
  catch (error) { next(error); }
});
router.patch('/admin/reports/:id', authenticate, authorize('super_admin'), async (req, res, next) => {
  try {
    if (!['reviewed', 'dismissed', 'remove_post'].includes(req.body.action)) return res.status(400).json({ error: { code: 'INVALID_ACTION', message: 'Choose reviewed, dismissed, or remove_post.' } });
    const report = await Report.findByIdAndUpdate(req.params.id, { $set: { status: req.body.action === 'dismissed' ? 'dismissed' : 'reviewed' } }, { new: true });
    if (!report) return res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: 'Report not found.' } });
    if (req.body.action === 'remove_post') await FarmerPost.updateOne({ _id: report.post }, { $set: { moderationStatus: 'removed' } });
    res.json({ data: report });
  } catch (error) { next(error); }
});

router.patch('/admin/users/:id/status', authenticate, authorize('super_admin'), async (req, res, next) => {
  try {
    if (!['active', 'suspended'].includes(req.body.status) || String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: { code: 'INVALID_STATUS', message: 'Choose an allowed account status.' } });
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true }).select('name email role status');
    if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found.' } });
    if (user.status === 'suspended') await FarmerPost.updateMany({ author: user._id, moderationStatus: 'published' }, { $set: { moderationStatus: 'review' } });
    res.json({ data: user });
  } catch (error) { next(error); }
});
router.get('/admin/users', authenticate, authorize('super_admin'), async (req, res, next) => {
  try {
    const query = {};
    if (['farmer', 'farm_owner', 'super_admin'].includes(req.query.role)) query.role = req.query.role;
    if (['active', 'suspended'].includes(req.query.status)) query.status = req.query.status;
    if (req.query.search) query.$or = [{ name: { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80), $options: 'i' } }, { email: { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80), $options: 'i' } }];
    const users = await User.find(query).select('name email role status profile createdAt').sort({ createdAt: -1 }).limit(200);
    res.json({ data: users });
  } catch (error) { next(error); }
});
router.patch('/admin/users/:id/role', authenticate, authorize('super_admin'), async (req, res, next) => {
  try {
    if (!['farmer', 'farm_owner', 'super_admin'].includes(req.body.role) || String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: { code: 'INVALID_ROLE', message: 'Choose a valid role for another account.' } });
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { role: req.body.role } }, { new: true }).select('name email role status');
    if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found.' } });
    res.json({ data: user });
  } catch (error) { next(error); }
});

export default router;
