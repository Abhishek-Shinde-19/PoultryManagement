import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts. Please try again later.' } } });
const publicUser = user => ({ id: user.id, name: user.name, email: user.email, role: user.role, profile: user.profile });
function issueToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw Object.assign(new Error('Authentication is not configured.'), { status: 503, code: 'AUTH_UNAVAILABLE' });
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 128) {
      return res.status(400).json({ error: { code: 'INVALID_REGISTRATION', message: 'Provide a name, valid email, and password between 10 and 128 characters.' } });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash, role: 'farmer' });
    return res.status(201).json({ data: { user: publicUser(user), token: issueToken(user) } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: { code: 'EMAIL_IN_USE', message: 'An account with this email already exists.' } });
    return next(error);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) return res.status(400).json({ error: { code: 'INVALID_LOGIN', message: 'Email and password are required.' } });
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || user.status !== 'active' || !await bcrypt.compare(password, user.passwordHash)) {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } });
    }
    return res.json({ data: { user: publicUser(user), token: issueToken(user) } });
  } catch (error) { return next(error); }
});

router.get('/me', authenticate, (req, res) => res.json({ data: { user: publicUser(req.user) } }));
export default router;
