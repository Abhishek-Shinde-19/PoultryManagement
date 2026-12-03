export function isLowStock({ currentQuantity, minimumStockQuantity }) {
  return minimumStockQuantity > 0 && currentQuantity <= minimumStockQuantity;
}

export function inventoryFilter(owner, { search, category, lowStock } = {}) {
  const filter = { owner, archived: false };
  if (category) filter.category = category;
  if (lowStock) {
    filter.minimumStockQuantity = { $gt: 0 };
    filter.$expr = { $lte: ['$currentQuantity', '$minimumStockQuantity'] };
  }
  if (typeof search === 'string' && search.trim()) {
    const literal = search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = { $regex: literal, $options: 'i' };
    filter.$or = [{ itemName: pattern }, { sku: pattern }];
  }
  return filter;
}

export function stockDelta(transactionType, quantity, direction) {
  const amount = Number(quantity);
  if (!Number.isFinite(amount) || amount <= 0) throw new TypeError('Transaction quantity must be positive.');
  if (transactionType === 'STOCK_IN') return amount;
  if (transactionType === 'STOCK_OUT') return -amount;
  if (transactionType === 'ADJUSTMENT' && direction === 'increase') return amount;
  if (transactionType === 'ADJUSTMENT' && direction === 'decrease') return -amount;
  throw new TypeError('Transaction type or adjustment direction is invalid.');
}

export function canApplyStockChange(currentQuantity, delta) {
  return Number.isFinite(currentQuantity) && Number.isFinite(delta) && currentQuantity + delta >= 0;
}
