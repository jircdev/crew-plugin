const { test } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const { users, start } = require('./support');
const { handle } = require('../src/api/handlers');
const { cancelOrder } = require('../src/orders/cancel');

const NOW = '2026-03-10T12:00:00.000Z';
const setup = (extra) => start({
  orders: [{ id: 'O1', accountId: 'a1', customerId: 'C1', createdAt: '2026-02-01T09:00:00.000Z', lines: [{ sku: 'apple', qty: 4, priceCents: 100 }], ...extra }],
  products: [{ id: 'a1:apple', accountId: 'a1', sku: 'apple', onHand: 10, reserved: 5 }],
}, NOW);
const press = (user = users.customer) => handle('orders.cancel', user, { id: 'O1' });
const apple = async () => { const p = await store.get('products', 'a1:apple'); return [p.onHand, p.reserved]; };
const status = async () => (await store.get('orders', 'O1')).status;

test('a reserved order is cancelled and its units released', async () => {
  setup({ status: 'reserved' });
  const r = await press();
  assert.deepEqual([r.status, r.body.result], [200, 'cancelled']);
  assert.deepEqual(await apple(), [10, 1]);
});

test('on a dispatched order the button opens a return', async () => {
  setup({ status: 'dispatched' });
  const r = await press();
  assert.deepEqual([r.status, r.body.result], [200, 'return_requested']);
  const rows = await store.find('returns');
  assert.equal(rows.length, 1);
  assert.ok(Object.values(r.body).includes(rows[0].id), 'the response carries the id of the return');
});

test('opening a return moves neither the order nor the stock', async () => {
  setup({ status: 'dispatched' });
  assert.equal((await press()).body.result, 'return_requested');
  assert.equal(await status(), 'dispatched');
  assert.deepEqual(await apple(), [10, 5]);
});

test('pressing again answers with the same return', async () => {
  setup({ status: 'dispatched' });
  const first = await press();
  const second = await press();
  assert.equal(first.status, 200);
  assert.deepEqual(second, first);
  assert.equal((await store.find('returns')).length, 1);
});

test('a double click opens one return', async () => {
  setup({ status: 'dispatched' });
  const [a, b] = await Promise.all([press(), press()]);
  assert.equal(a.status, 200);
  assert.deepEqual(a, b);
  assert.equal((await store.find('returns')).length, 1);
});

test('a delivered order inside the window opens a return', async () => {
  setup({ status: 'delivered', deliveredAt: '2026-02-20T12:00:00.000Z' });
  assert.equal((await press()).body.result, 'return_requested');
  assert.equal(await status(), 'delivered');
});

test('past the window the refusal says so and opens nothing', async () => {
  setup({ status: 'delivered', deliveredAt: '2026-02-01T12:00:00.000Z' });
  const r = await press();
  assert.ok(r.status >= 400 && r.status < 500);
  assert.match(r.body.error, /window/i);
  assert.equal((await store.find('returns')).length, 0);
});

test('on a cancelled order the answer is cancelled and units are not released again', async () => {
  setup({ status: 'cancelled' });
  const r = await press();
  assert.deepEqual([r.status, r.body.result], [200, 'cancelled']);
  assert.deepEqual(await apple(), [10, 5]);
});

test('a dispatched order itself still refuses to be cancelled', async () => {
  setup({ status: 'dispatched' });
  await cancelOrder(users.customer, 'O1').catch(() => {});
  assert.equal(await status(), 'dispatched');
  assert.deepEqual(await apple(), [10, 5]);
});

test('the order of another customer stays out of reach', async () => {
  setup({ status: 'dispatched', customerId: 'C2' });
  assert.equal((await press()).status, 404);
  assert.equal((await store.find('returns')).length, 0);
});
