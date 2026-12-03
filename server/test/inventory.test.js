import assert from 'node:assert/strict';
import test from 'node:test';
import { inventoryFilter, isLowStock } from '../src/utils/inventory.js';

test('low stock includes the minimum and requires a configured threshold', () => {
  assert.deepEqual(inventoryFilter('farm', { lowStock: true }), {
    owner: 'farm', archived: false, minimumStockQuantity: { $gt: 0 },
    $expr: { $lte: ['$currentQuantity', '$minimumStockQuantity'] }
  });
  for (const [currentQuantity, minimumStockQuantity, expected] of [
    [0, 0, false], [0, 2, true], [2, 2, true], [3, 2, false]
  ]) {
    assert.equal(isLowStock({ currentQuantity, minimumStockQuantity }), expected);
  }
});

test('item and SKU searches match punctuation literally and ignore case', () => {
  const filter = inventoryFilter('farm', { category: 'Other', search: ' a.[2]+ ' });
  assert.equal(filter.category, 'Other');
  for (const pattern of [filter.$or[0].itemName, filter.$or[1].sku]) {
    const search = new RegExp(pattern.$regex, pattern.$options);
    assert.ok(search.test('part-A.[2]+'));
    assert.equal(search.test('part-AB22'), false);
  }
  assert.deepEqual(inventoryFilter('farm', { search: '  ' }), { owner: 'farm', archived: false });
});
