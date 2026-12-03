import assert from 'node:assert/strict';
import test from 'node:test';
import { ledgerCsv } from '../src/inventory/ledgerCsv.js';

test('CSV exports quoted text, UTC dates and numeric signed movements', () => {
  const output = ledgerCsv([{
    date: '2026-12-04T00:10:00+05:30',
    item: { itemName: 'Gloves, large', sku: 'G-12', unit: 'pairs' },
    transactionType: 'STOCK_OUT', delta: -2, balanceAfter: 8,
    reason: 'Used "two"\nfor shed cleaning',
  }]);
  assert.ok(output.endsWith('"2026-12-03","Gloves, large","G-12","Stock out",-2,8,"pairs","","","Used ""two""\nfor shed cleaning"\r\n'));
});

test('spreadsheet formula prefixes in text fields are exported as text', () => {
  for (const reason of ['=1+1', ' +1', '-2', '@SUM()', '\tvalue', '\rvalue']) {
    const csv = ledgerCsv([{ date: '2026-01-01', transactionType: 'ADJUSTMENT', delta: 1, balanceAfter: 1, reason }]);
    assert.ok(csv.endsWith('"\'' + reason + '"\r\n'));
  }
});
