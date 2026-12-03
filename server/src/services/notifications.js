import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/index.js';

export async function upsertNotification(data) {
  if (data.dedupeKey) {
    const { isRead, ...fields } = data;
    const notification = await Notification.findOneAndUpdate({ dedupeKey: data.dedupeKey }, { $set: fields, $setOnInsert: { isRead: false } }, { upsert: true, new: true, setDefaultsOnInsert: true });
    emitToUser(data.user, 'notification:new', notification.toObject());
    return notification;
  }
  const notification = await Notification.create(data);
  emitToUser(data.user, 'notification:new', notification.toObject());
  return notification;
}
