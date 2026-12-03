import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

let io;
export function initializeSockets(server) {
  io = new Server(server, { cors: { origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map(x => x.trim()), methods: ['GET', 'POST'] } });
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const claims = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findOne({ _id: claims.sub, status: 'active' }).select('_id');
      if (!user) return next(new Error('unauthorized'));
      socket.data.userId = String(user._id);
      return next();
    } catch { return next(new Error('unauthorized')); }
  });
  io.on('connection', socket => socket.join(`user:${socket.data.userId}`));
  return io;
}
export function emitToUser(userId, event, payload) { io?.to(`user:${userId}`).emit(event, payload); }
