import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import User from '../models/User.js';
import FarmerPost from '../models/FarmerPost.js';
import Report from '../models/Report.js';
import KnowledgeArticle from '../models/KnowledgeArticle.js';
import Enquiry from '../models/Enquiry.js';

const router = Router(); router.use(authenticate, authorize('super_admin'));
router.get('/', async (req, res, next) => {
  try {
    const [users, farmers, owners, posts, reports, articles, enquiries] = await Promise.all([
      User.countDocuments({ status: 'active' }), User.countDocuments({ role: 'farmer', status: 'active' }), User.countDocuments({ role: 'farm_owner', status: 'active' }),
      FarmerPost.countDocuments({ moderationStatus: 'published' }), Report.countDocuments({ status: 'pending' }), KnowledgeArticle.countDocuments({ status: 'published' }), Enquiry.countDocuments({ status: 'pending' })
    ]);
    res.json({ data: { activeUsers: users, activeFarmers: farmers, activeFarmOwners: owners, publishedPosts: posts, pendingReports: reports, publishedArticles: articles, pendingEnquiries: enquiries } });
  } catch (error) { next(error); }
});
export default router;
