import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function authenticate(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } });
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(claims.sub).select('name email role status profile');
    if (!user || user.status !== 'active') return res.status(401).json({ error: { code: 'ACCOUNT_UNAVAILABLE', message: 'This account is unavailable.' } });
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Your session is invalid or expired. Sign in again.' } });
    return next(error);
  }
}

export async function optionalAuthenticate(req, res, next) {
  if (!req.get('authorization')) return next();
  return authenticate(req, res, next);
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have access to this feature.' } });
    return next();
  };
}

export function requireFarmOwner(req, res, next) {
  if (!req.user || req.user.role !== 'farm_owner') return res.status(403).json({ error: { code: 'FARM_ACCESS_REQUIRED', message: 'A farm owner account is required.' } });
  return next();
}
