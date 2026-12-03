import assert from 'node:assert/strict';
import test from 'node:test';
import { loadFarmSection } from '../src/farm/loadFarmSection.js';

test('each farm screen requests only its own records and form options', async () => {
  const expected = {
    sheds: ['/sheds'],
    batches: ['/batches', '/sheds'],
    records: ['/daily-records', '/batches'],
    inventory: ['/inventory', '/batches'],
    'stock-ledger': ['/inventory/transactions'],
    supplies: ['/company-supplies', '/batches'],
    expenses: ['/expenses', '/batches'],
    notifications: ['/notifications'],
    dashboard: ['/analytics/dashboard'],
    iot: ['/iot/devices', '/iot/readings', '/sheds'],
  };
  for (const [section, paths] of Object.entries(expected)) {
    const calls = [];
    const signal = new AbortController().signal;
    const api = { async get(path, options) {
      calls.push(path);
      assert.equal(options.signal, signal);
      if (path === '/batches' && section !== 'batches') assert.deepEqual(options.params, { status: 'Active' });
      return { data: { data: [path], unreadCount: 2 } };
    } };
    const result = await loadFarmSection(api, section, 30, signal);
    assert.deepEqual(calls, paths, section);
    if (section === 'notifications') assert.equal(result.data.unreadCount, 2);
    if (section === 'iot') assert.deepEqual(result.data.devices, ['/iot/devices']);
    if (section === 'inventory') assert.deepEqual(result.batchOptions, ['/batches']);
  }
});
