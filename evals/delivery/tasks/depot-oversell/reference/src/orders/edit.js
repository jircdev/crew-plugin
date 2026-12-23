const store = require('../store');
const audit = require('../audit');
const { can } = require('../access');
const { findOrder } = require('./find');
const { withLock } = require('../lib/lock');
const { move } = require('../stock/reservations');
const { PermissionError, ValidationError, ConflictError } = require('../errors');

async function changeQuantity(user, id, sku, qty) {
  if (!can(user, 'orders.edit')) throw new PermissionError('cannot edit orders');
  if (!Number.isInteger(qty) || qty < 1) throw new ValidationError('quantities are whole units');
  return withLock(`order:${id}`, async () => {
  const order = await findOrder(user, id);
  if (order.status !== 'reserved') throw new ConflictError('only a reserved order can change');
  const line = order.lines.find((l) => l.sku === sku);
  if (!line) throw new ValidationError(`the order has no ${sku}`);
  await move(order.accountId, [{ sku, qty: qty - line.qty }]);
  line.qty = qty;
  await store.put('orders', order);
  await audit.record(user, order.accountId, 'order.edited', id, { sku, qty });
  return order;
  });
}

module.exports = { changeQuantity };
