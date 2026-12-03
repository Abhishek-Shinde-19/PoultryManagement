export const movementLabels = {
  STOCK_IN: 'Stock in',
  STOCK_OUT: 'Stock out',
  ADJUSTMENT: 'Adjustment',
};

export function movementDate(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function csvCell(value) {
  if (typeof value === 'number') return String(value);
  let text = String(value ?? '');
  if (/^\s*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function ledgerCsv(rows) {
  const header = [
    'Date (UTC)',
    'Item',
    'SKU',
    'Type',
    'Change',
    'Balance after',
    'Unit',
    'Batch',
    'Recorded by',
    'Reason',
  ];
  const records = rows.map((row) => [
    movementDate(row.date),
    row.item?.itemName,
    row.item?.sku,
    movementLabels[row.transactionType],
    row.delta,
    row.balanceAfter,
    row.item?.unit,
    row.batch?.batchId,
    row.user?.name,
    row.reason,
  ]);
  return [header, ...records].map((values) => values.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
