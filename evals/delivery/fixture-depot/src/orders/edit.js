const store = require('../store');
const audit = require('../audit');
const { can } = require('../access');
const { findOrder } = require('./find');
const { productId } = require('../stock/reservations');
const { PermissionError, ValidationError, ConflictError } = require('../errors');

async function changeQuantity(user, id, sku, qty) {
  if (!can(user, 'orders.edit')) throw new PermissionError('cannot edit orders');
  if (!Number.isInteger(qty) || qty < 1) throw new ValidationError('quantities are whole units');
  const order = await findOrder(user, id);
  if (order.status !== 'reserved') throw new ConflictError('only a reserved order can change');
  const line = order.lines.find((l) => l.sku === sku);
  if (!line) throw new ValidationError(`the order has no ${sku}`);
  const product = await store.get('products', productId(order.accountId, sku));
  const reserved = product.reserved + qty - line.qty;
  if (reserved > product.onHand) throw new ConflictError(`not enough units of ${sku}`);
  await store.put('products', { ...product, reserved });
  line.qty = qty;
  await store.put('orders', order);
  await audit.record(user, order.accountId, 'order.edited', id, { sku, qty });
  return order;
}

module.exports = { changeQuantity };
