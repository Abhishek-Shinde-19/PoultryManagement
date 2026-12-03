import { ledgerPageSize, ledgerQuery } from '../utils/stockLedger.js';
import { Router } from 'express';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Batch from '../models/Batch.js';
import InventoryItem from '../models/InventoryItem.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import Notification from '../models/Notification.js';
import { upsertNotification } from '../services/notifications.js';
import { inventoryFilter, isLowStock, stockDelta } from '../utils/inventory.js';

const router = Router(); router.use(authenticate, requireFarmOwner);
const categories = ['Medicines', 'Disinfectants', 'Cleaning materials', 'Protective equipment', 'Farm equipment', 'Other'];
router.get('/', async (req, res, next) => {
  try {
    const { category, search, lowStock } = req.query;
    const query = inventoryFilter(req.user._id, {
      category: categories.includes(category) ? category : undefined,
      search,
      lowStock: lowStock === 'true'
    });
    const items = await InventoryItem.find(query).sort({ itemName: 1 }).limit(500).lean();
    res.json({ data: items.map(item => ({ ...item, lowStock: isLowStock(item) })) });
  } catch (error) { next(error); }
});
router.get('/transactions', async (req, res, next) => {
  let query;
  try {
    query = ledgerQuery(req.user._id, req.query);
  } catch (error) {
    return res.status(400).json({ error: { code: 'INVALID_LEDGER_FILTER', message: error.message } });
  }
  try {
    const rows = await InventoryTransaction.find(query.filter)
      .select('item batch user date transactionType delta balanceAfter reason')
      .populate('item', 'itemName sku unit archived')
      .populate('batch', 'batchId')
      .populate('user', 'name')
      .sort({ date: -1, _id: -1 })
      .skip((query.page - 1) * ledgerPageSize)
      .limit(ledgerPageSize + 1)
      .lean();
    res.json({
      data: rows.slice(0, ledgerPageSize),
      pagination: { page: query.page, limit: ledgerPageSize, hasNext: rows.length > ledgerPageSize }
    });
  } catch (error) { next(error); }
});
router.post('/', async (req, res, next) => {
  try {
    const { itemName, sku = '', category, description = '', unit, minimumStockQuantity = 0, expiryDate, supplier = '', stockSource } = req.body;
    if (!String(itemName || '').trim() || !categories.includes(category) || !String(unit || '').trim() || !['Company supplied', 'Farmer purchased', 'Other'].includes(stockSource) || !Number.isFinite(Number(minimumStockQuantity)) || Number(minimumStockQuantity) < 0 || req.body.currentQuantity !== undefined) return res.status(400).json({ error: { code: 'INVALID_INVENTORY_ITEM', message: 'Provide item name, category, unit, source and a valid minimum. Create the item at zero stock, then record stock-in.' } });
    const item = await InventoryItem.create({ owner: req.user._id, itemName: String(itemName).trim(), sku, category, description, unit: String(unit).trim(), minimumStockQuantity: Number(minimumStockQuantity), expiryDate: expiryDate ? new Date(expiryDate) : undefined, supplier, stockSource });
    res.status(201).json({ data: item });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ error: { code: 'SKU_IN_USE', message: 'That item code is already in use.' } }); next(error); }
});
router.patch('/:id', async (req, res, next) => {
  try {
    const fields = ['itemName', 'sku', 'category', 'description', 'unit', 'minimumStockQuantity', 'expiryDate', 'supplier', 'stockSource'];
    const patch = Object.fromEntries(fields.filter(field => req.body[field] !== undefined).map(field => [field, req.body[field]]));
    if (req.body.currentQuantity !== undefined) return res.status(400).json({ error: { code: 'USE_STOCK_TRANSACTION', message: 'Stock quantity can only change through a stock transaction.' } });
    const item = await InventoryItem.findOneAndUpdate({ _id: req.params.id, owner: req.user._id, archived: false }, patch, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ error: { code: 'ITEM_NOT_FOUND', message: 'Inventory item not found.' } });
    try {
      if (patch.minimumStockQuantity !== undefined || patch.expiryDate !== undefined) await Notification.deleteMany({ relatedEntityId: item._id, type: 'medicine_expiry' });
      if (isLowStock(item)) await upsertNotification({ user: item.owner, title: 'Low inventory', message: `${item.itemName} is at ${item.currentQuantity} ${item.unit}. Minimum stock is ${item.minimumStockQuantity} ${item.unit}.`, type: 'low_inventory', severity: 'warning', relatedEntityId: item._id, dedupeKey: `low-stock:${item._id}` });
      else await Notification.deleteOne({ dedupeKey: `low-stock:${item._id}` });
    } catch (notificationError) { console.error('Inventory alert update failed:', notificationError.message); }
    res.json({ data: item });
  } catch (error) { next(error); }
});
router.delete('/:id', async (req, res, next) => {
  try {
    const item = await InventoryItem.findOne({ _id: req.params.id, owner: req.user._id, archived: false });
    if (!item) return res.status(404).json({ error: { code: 'ITEM_NOT_FOUND', message: 'Inventory item not found.' } });
    if (item.currentQuantity !== 0) return res.status(409).json({ error: { code: 'ITEM_HAS_STOCK', message: 'Record stock-out before removing this item.' } });
    if (await InventoryTransaction.exists({ item: item._id })) item.archived = true; else await item.deleteOne();
    if (item.archived) await item.save();
    await Notification.deleteMany({ relatedEntityId: item._id });
    res.status(204).end();
  } catch (error) { next(error); }
});
router.post('/:id/transactions', async (req, res, next) => {
  let delta = 0; let changed = false;
  try {
    const item = await InventoryItem.findOne({ _id: req.params.id, owner: req.user._id, archived: false });
    if (!item) return res.status(404).json({ error: { code: 'ITEM_NOT_FOUND', message: 'Inventory item not found.' } });
    const { transactionType, quantity, reason, batchId, date = new Date() } = req.body;
    const amount = Number(quantity); const transactionDate = new Date(date);
    if (!['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'].includes(transactionType) || !Number.isFinite(amount) || amount <= 0 || !String(reason || '').trim() || Number.isNaN(transactionDate.valueOf()) || (transactionType === 'ADJUSTMENT' && !['increase', 'decrease'].includes(req.body.direction))) return res.status(400).json({ error: { code: 'INVALID_TRANSACTION', message: 'Choose a transaction type, positive quantity, reason and valid date.' } });
    if (batchId && !await Batch.exists({ _id: batchId, owner: req.user._id })) return res.status(400).json({ error: { code: 'INVALID_BATCH', message: 'Choose a batch on your farm.' } });
    if (transactionType === 'ADJUSTMENT' && req.user.role !== 'farm_owner') return res.status(403).json({ error: { code: 'ADJUSTMENT_REQUIRES_OWNER', message: 'Only a farm owner can adjust stock balances.' } });
    delta = stockDelta(transactionType, amount, req.body.direction);
    const filter = { _id: item._id, owner: req.user._id, archived: false };
    if (delta < 0) filter.currentQuantity = { $gte: Math.abs(delta) };
    const updated = await InventoryItem.findOneAndUpdate(filter, { $inc: { currentQuantity: delta } }, { new: true });
    if (!updated) return res.status(409).json({ error: { code: 'INSUFFICIENT_STOCK', message: 'This transaction would make stock negative.' } });
    changed = true;
    const transaction = await InventoryTransaction.create({ owner: req.user._id, item: item._id, transactionType, quantity: amount, delta, balanceAfter: updated.currentQuantity, date: transactionDate, user: req.user._id, batch: batchId || undefined, reason: String(reason).trim() });
    changed = false;
    try {
      await upsertNotification({ user: req.user._id, title: 'Inventory updated', message: `${updated.itemName}: ${transactionType.replace('_', ' ').toLowerCase()} ${amount} ${updated.unit}. New balance: ${updated.currentQuantity} ${updated.unit}.`, type: 'inventory', severity: 'info', relatedEntityId: updated._id, dedupeKey: `inventory-transaction:${transaction._id}` });
      if (isLowStock(updated)) await upsertNotification({ user: req.user._id, title: 'Low inventory', message: `${updated.itemName} is at ${updated.currentQuantity} ${updated.unit}. Minimum stock is ${updated.minimumStockQuantity} ${updated.unit}.`, type: 'low_inventory', severity: 'warning', relatedEntityId: updated._id, dedupeKey: `low-stock:${updated._id}` });
      else await Notification.deleteOne({ dedupeKey: `low-stock:${updated._id}` });
    } catch (notificationError) { console.error('Low-stock notification could not be updated:', notificationError.message); }
    res.status(201).json({ data: transaction, currentQuantity: updated.currentQuantity });
  } catch (error) {
    if (changed) await InventoryItem.updateOne({ _id: req.params.id, owner: req.user._id }, { $inc: { currentQuantity: -delta } }).catch(() => {});
    next(error);
  }
});
router.get('/:id/transactions', async (req, res, next) => {
  try {
    if (!await InventoryItem.exists({ _id: req.params.id, owner: req.user._id })) return res.status(404).json({ error: { code: 'ITEM_NOT_FOUND', message: 'Inventory item not found.' } });
    const transactions = await InventoryTransaction.find({ item: req.params.id, owner: req.user._id }).populate('user', 'name').populate('batch', 'batchId name').sort({ date: -1 }).limit(500);
    res.json({ data: transactions });
  } catch (error) { next(error); }
});
export default router;
