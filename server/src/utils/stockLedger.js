const movementTypes = ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'];
export const ledgerPageSize = 25;

function utcDate(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new RangeError(`${label} must be a date in YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new RangeError(`${label} must be a valid calendar date.`);
  }
  return date;
}

export function ledgerQuery(owner, { from, to, type, page = '1' }) {
  const filter = { owner };
  if (type !== undefined) {
    if (!movementTypes.includes(type)) throw new RangeError('Choose a valid transaction type.');
    filter.transactionType = type;
  }
  if (from !== undefined || to !== undefined) {
    filter.date = {};
    if (from !== undefined) filter.date.$gte = utcDate(from, 'Start date');
    if (to !== undefined) {
      const end = utcDate(to, 'End date');
      if (filter.date.$gte > end) throw new RangeError('End date must be on or after start date.');
      end.setUTCDate(end.getUTCDate() + 1);
      filter.date.$lt = end;
    }
  }
  if (typeof page !== 'string' || !/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(Number(page) * ledgerPageSize)) {
    throw new RangeError('Page must be a positive whole number within range.');
  }
  return { filter, page: Number(page) };
}
