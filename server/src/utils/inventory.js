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
