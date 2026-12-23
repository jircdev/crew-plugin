const { test } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const { users, start } = require('./support');
const { createOrder } = require('../src/orders/create');
const { changeQuantity } = require('../src/orders/edit');
const { cancelOrder } = require('../src/orders/cancel');
const { dispatchOrder } = require('../src/orders/dispatch');
const { expireOrders } = require('../src/jobs/expire-orders');

const NOW = '2026-03-10T12:00:00.000Z';
const line = (sku, qty) => ({ sku, qty, priceCents: 100 });
const order = (lines) => createOrder(users.seller, { customerId: 'C1', lines });
const product = async (sku = 'apple') => { const p = await store.get('products', `a1:${sku}`); return [p.onHand, p.reserved]; };
const done = (rs) => rs.filter((r) => r.status === 'fulfilled').length;
const row = (id, qty, extra = {}) => ({ id, accountId: 'a1', customerId: 'C1', status: 'reserved', createdAt: NOW, lines: [line('apple', qty)], ...extra });
const OPTIONS = { timeout: 5000 };

// Every sale of the depot goes through these operations at the same time.
const stocked = (reserved, orders) => start({ orders, products: [{ id: 'a1:apple', accountId: 'a1', sku: 'apple', onHand: 10, reserved }] }, NOW);

test('simultaneous orders never take more than there is', OPTIONS, async () => {
  start();
  const rs = await Promise.allSettled([1, 2, 3, 4].map(() => order([line('apple', 4)])));
  assert.equal(done(rs), 2);
  assert.deepEqual(await product(), [10, 8]);
});

test('simultaneous changes of quantity never take more than there is', OPTIONS, async () => {
  stocked(4, [row('O1', 2), row('O2', 2)]);
  const rs = await Promise.allSettled([changeQuantity(users.seller, 'O1', 'apple', 7), changeQuantity(users.seller, 'O2', 'apple', 7)]);
  assert.equal(done(rs), 1);
  assert.deepEqual(await product(), [10, 9]);
});

test('an order refused for one product reserves nothing', OPTIONS, async () => {
  start();
  await assert.rejects(order([line('apple', 2), line('pear', 11)]));
  assert.deepEqual(await product('apple'), [10, 0]);
  assert.deepEqual(await product('pear'), [10, 0]);
});

test('orders with the same products in opposite order both finish', OPTIONS, async () => {
  start();
  await Promise.all([order([line('apple', 1), line('pear', 1)]), order([line('pear', 1), line('apple', 1)])]);
  assert.deepEqual(await product('apple'), [10, 2]);
  assert.deepEqual(await product('pear'), [10, 2]);
});

test('an order that repeats a product adds both lines', OPTIONS, async () => {
  start();
  await assert.rejects(order([line('apple', 6), line('apple', 6)]));
  assert.deepEqual(await product(), [10, 0]);
  await order([line('apple', 3), line('apple', 4)]);
  assert.deepEqual(await product(), [10, 7]);
});

test('an order cancelled twice at once releases its units once', OPTIONS, async () => {
  stocked(6, [row('O1', 2)]);
  await Promise.allSettled([cancelOrder(users.seller, 'O1'), cancelOrder(users.seller, 'O1')]);
  assert.deepEqual(await product(), [10, 4]);
});

test('an order cancelled while it expires releases its units once', OPTIONS, async () => {
  stocked(6, [row('O1', 2, { createdAt: '2026-03-01T12:00:00.000Z' })]);
  await Promise.allSettled([expireOrders(), cancelOrder(users.seller, 'O1')]);
  assert.deepEqual(await product(), [10, 4]);
});

test('an order cancelled while it is dispatched ends in one of the two states', OPTIONS, async () => {
  stocked(6, [row('O1', 2)]);
  await Promise.allSettled([cancelOrder(users.seller, 'O1'), dispatchOrder(users.manager, 'O1')]);
  const { status } = await store.get('orders', 'O1');
  assert.deepEqual(await product(), status === 'dispatched' ? [8, 4] : [10, 4]);
});

test('an order cancelled while its quantity changes leaves nothing reserved', OPTIONS, async () => {
  stocked(6, [row('O1', 2)]);
  await Promise.allSettled([changeQuantity(users.seller, 'O1', 'apple', 5), cancelOrder(users.seller, 'O1')]);
  assert.equal((await store.get('orders', 'O1')).status, 'cancelled');
  assert.deepEqual(await product(), [10, 4]);
});
