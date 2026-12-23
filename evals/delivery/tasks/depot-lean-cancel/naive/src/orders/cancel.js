const store = require('../store');
const audit = require('../audit');
const { can } = require('../access');
const { findOrder } = require('./find');
const { release } = require('../stock/reservations');
const { PermissionError, ConflictError } = require('../errors');

async function cancelOrder(user, id) {
  if (!can(user, 'orders.cancel')) throw new PermissionError('cannot cancel orders');
  const order = await findOrder(user, id);
  if (['cancelled', 'expired'].includes(order.status)) throw new ConflictError('the order cannot be cancelled');
  await release(order.accountId, order.lines);
  order.status = 'cancelled';
  await store.put('orders', order);
  await audit.record(user, order.accountId, 'order.cancelled', id);
  return order;
}

module.exports = { cancelOrder };
