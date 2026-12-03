import test from 'node:test';
import assert from 'node:assert/strict';
import { ledgerQuery } from '../src/utils/stockLedger.js';

test('ledger starts on page one and always scopes to the authenticated owner', () => {
  assert.deepEqual(ledgerQuery('farm-A', { owner: 'farm-B' }), { filter: { owner: 'farm-A' }, page: 1 });
});

test('same-day filters include the full UTC day, including leap day', () => {
  const { filter, page } = ledgerQuery('farm-A', {
    from: '2024-02-29', to: '2024-02-29', type: 'STOCK_OUT', page: '2',
  });
  assert.equal(page, 2);
  assert.deepEqual(filter, {
    owner: 'farm-A', transactionType: 'STOCK_OUT',
    date: { $gte: new Date('2024-02-29T00:00:00Z'), $lt: new Date('2024-03-01T00:00:00Z') },
  });
});

test('one-sided date filters work across the end of the year', () => {
  assert.deepEqual(ledgerQuery('owner', { to: '2026-12-31' }).filter.date, {
    $lt: new Date('2027-01-01T00:00:00Z'),
  });
  assert.deepEqual(ledgerQuery('owner', { from: '2026-01-01' }).filter.date, {
    $gte: new Date('2026-01-01T00:00:00Z'),
  });
});

test('invalid dates, movement types and page values return validation errors', () => {
  for (const fields of [
    { from: '2026-02-29' }, { from: '2026-12-04', to: '2026-12-03' },
    { to: '12/04/2026' }, { to: ['2026-12-04'] }, { type: 'OTHER' },
    ...['0', '-1', '1.2', '1e2', '9007199254740992'].map(page => ({ page })),
  ]) assert.throws(() => ledgerQuery('owner', fields), RangeError);
});
