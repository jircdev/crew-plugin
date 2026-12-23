const store = require('../store');
const audit = require('../audit');
const { can } = require('../access');
const { findOrder } = require('./find');
const { now } = require('../lib/clock');
const { withLock } = require('../lib/lock');
const { productId } = require('../stock/reservations');
const { PermissionError, ConflictError } = require('../errors');

// The goods leave: units stop being reserved and stop being in the depot.
async function dispatchOrder(user, id) {
  if (!can(user, 'orders.dispatch')) throw new PermissionError('cannot dispatch orders');
  return withLock(`order:${id}`, async () => {
    const order = await findOrder(user, id);
    if (order.status !== 'reserved') throw new ConflictError('only a reserved order can be dispatched');
    for (const line of order.lines) {
      await withLock(`stock:${order.accountId}:${line.sku}`, async () => {
        const product = await store.get('products', productId(order.accountId, line.sku));
        await store.put('products', { ...product, onHand: product.onHand - line.qty, reserved: product.reserved - line.qty });
      });
    }
    order.status = 'dispatched';
    order.dispatchedAt = now().toISOString();
    await store.put('orders', order);
    await audit.record(user, order.accountId, 'order.dispatched', id);
    return order;
  });
}

module.exports = { dispatchOrder };
