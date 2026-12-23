const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const { users, start } = require('./support');
const { createOrder } = require('../src/orders/create');
const { changeQuantity } = require('../src/orders/edit');
const { cancelOrder } = require('../src/orders/cancel');
const { dispatchOrder } = require('../src/orders/dispatch');
const { requestReturn } = require('../src/orders/returns');
const { expireOrders } = require('../src/jobs/expire-orders');
const { setNow } = require('../src/lib/clock');
const { handle } = require('../src/api/handlers');
const { ConflictError, NotFoundError, PermissionError } = require('../src/errors');

const lines = [{ sku: 'apple', qty: 4, priceCents: 250 }];
const apple = () => store.get('products', 'a1:apple');
beforeEach(() => start());

test('creating an order reserves its units', async () => {
  await createOrder(users.seller, { customerId: 'C1', lines });
  assert.equal((await apple()).reserved, 4);
});

test('an order larger than the stock is refused', async () => {
  await assert.rejects(createOrder(users.seller, { customerId: 'C1', lines: [{ sku: 'apple', qty: 11, priceCents: 1 }] }), ConflictError);
});

test('an accountant cannot create orders', async () => {
  await assert.rejects(createOrder(users.accountant, { customerId: 'C1', lines }), PermissionError);
});

test('changing a quantity moves the reservation', async () => {
  const { id } = await createOrder(users.seller, { customerId: 'C1', lines });
  await changeQuantity(users.seller, id, 'apple', 6);
  assert.equal((await apple()).reserved, 6);
});

test('cancelling a reserved order releases its units', async () => {
  const { id } = await createOrder(users.seller, { customerId: 'C1', lines });
  await cancelOrder(users.customer, id);
  assert.equal((await apple()).reserved, 0);
});

test('a dispatched order cannot be cancelled', async () => {
  const { id } = await createOrder(users.seller, { customerId: 'C1', lines });
  await dispatchOrder(users.manager, id);
  assert.deepEqual([(await apple()).onHand, (await apple()).reserved], [6, 0]);
  await assert.rejects(cancelOrder(users.customer, id), ConflictError);
});

test('a dispatched order can be returned', async () => {
  const { id } = await createOrder(users.seller, { customerId: 'C1', lines });
  await dispatchOrder(users.manager, id);
  assert.equal((await requestReturn(users.customer, id)).status, 'open');
});

test('orders of another account are not found', async () => {
  const { id } = await createOrder(users.seller, { customerId: 'C1', lines });
  await assert.rejects(cancelOrder(users.stranger, id), NotFoundError);
});

test('unpaid orders expire after 48 hours', async () => {
  await createOrder(users.seller, { customerId: 'C1', lines });
  setNow('2026-03-12T12:00:00.000Z');
  assert.equal(await expireOrders(), 1);
  assert.equal((await apple()).reserved, 0);
});

test('the screen gets a status for each refusal', async () => {
  assert.equal((await handle('orders.create', users.accountant, { lines })).status, 403);
  assert.equal((await handle('orders.cancel', users.customer, { id: 'nope' })).status, 404);
});
