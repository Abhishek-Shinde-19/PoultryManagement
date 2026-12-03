import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import Enquiry from '../models/Enquiry.js';

const router = Router();
const enquiryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Please wait before sending another enquiry.' } } });
const clean = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

router.post('/', enquiryLimiter, async (req, res, next) => {
  try {
    const name = clean(req.body.name, 100);
    const mobile = clean(req.body.mobile, 30);
    const email = clean(req.body.email, 254).toLowerCase();
    const subject = clean(req.body.subject, 150);
    const message = clean(req.body.message, 3000);
    if (!name || !subject || message.length < 10 || (!mobile && !email)) {
      return res.status(400).json({ error: { code: 'INVALID_ENQUIRY', message: 'Name, subject, a message of at least 10 characters, and an email or mobile number are required.' } });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: { code: 'INVALID_EMAIL', message: 'Enter a valid email address.' } });
    }
    const enquiry = await Enquiry.create({ name, mobile, email, subject, message });
    return res.status(201).json({ message: 'Enquiry received.', data: { id: enquiry.id } });
  } catch (error) { return next(error); }
});

export default router;
