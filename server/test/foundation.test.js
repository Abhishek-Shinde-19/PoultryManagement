import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import app from '../src/app.js';
import { authorize } from '../src/middleware/auth.js';
import { canApplyStockChange, stockDelta } from '../src/utils/inventory.js';

let server;
let origin;

before(async () => {
  server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => new Promise(resolve => server.close(resolve)));

test('health route reports API status without claiming MongoDB is connected', async () => {
  const response = await fetch(`${origin}/api/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.database, 'disconnected');
});

test('unknown routes return a consistent JSON not-found error', async () => {
  const response = await fetch(`${origin}/api/not-a-route`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, 'NOT_FOUND');
});

test('public enquiry rejects missing contact details before attempting persistence', async () => {
  const response = await fetch(`${origin}/api/enquiries`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Demo Visitor', subject: 'Question', message: 'This message is long enough.' }) });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'INVALID_ENQUIRY');
});

test('public enquiry rejects malformed email addresses', async () => {
  const response = await fetch(`${origin}/api/enquiries`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Demo Visitor', email: 'not-an-email', subject: 'Question', message: 'This message is long enough.' }) });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'INVALID_EMAIL');
});

test('public registration rejects invalid credentials before persistence', async () => {
  const response = await fetch(`${origin}/api/auth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'A', email: 'bad', password: 'short' }) });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'INVALID_REGISTRATION');
});

test('public login requires both email and password', async () => {
  const response = await fetch(`${origin}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'farmer@example.test' }) });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'INVALID_LOGIN');
});

test('backend role guard rejects community users from farm owner routes', () => {
  let nextCalled = false;
  let status;
  let payload;
  const req = { user: { role: 'farmer' } };
  const res = { status(code) { status = code; return this; }, json(body) { payload = body; return this; } };
  authorize('farm_owner')(req, res, () => { nextCalled = true; });
  assert.equal(status, 403);
  assert.equal(payload.error.code, 'FORBIDDEN');
  assert.equal(nextCalled, false);
});

test('private shed routes reject anonymous requests before database access', async () => {
  const response = await fetch(`${origin}/api/sheds`);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, 'UNAUTHENTICATED');
});

test('private farm, admin and report APIs require authentication', async () => {
  for (const path of ['/api/batches', '/api/inventory', '/api/expenses', '/api/analytics/dashboard', '/api/reports/summary.pdf', '/api/community/admin/users', '/api/admin/enquiries', '/api/iot/devices']) {
    const response = await fetch(`${origin}${path}`);
    assert.equal(response.status, 401, `${path} should reject an anonymous request`);
  }
});

test('mortality calculation returns live birds and percentage from supplied values', async () => {
  const response = await fetch(`${origin}/api/farm-calculations/mortality?initialBirds=1000&cumulativeMortality=12`);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, { liveBirds: 988, mortalityPercent: 1.2 });
});

test('mortality calculation rejects mortality above placement', async () => {
  const response = await fetch(`${origin}/api/farm-calculations/mortality?initialBirds=100&cumulativeMortality=101`);
  assert.equal(response.status, 400);
});

test('inventory stock-out calculations reject negative balances', () => {
  assert.equal(stockDelta('STOCK_IN', 5), 5);
  assert.equal(stockDelta('STOCK_OUT', 3), -3);
  assert.equal(canApplyStockChange(3, -3), true);
  assert.equal(canApplyStockChange(3, -4), false);
});

test('inventory adjustments require a clear direction', () => {
  assert.equal(stockDelta('ADJUSTMENT', 2, 'decrease'), -2);
  assert.throws(() => stockDelta('ADJUSTMENT', 2), TypeError);
});
