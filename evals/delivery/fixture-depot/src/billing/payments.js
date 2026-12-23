const store = require('../store');
const audit = require('../audit');
const { now } = require('../lib/clock');
const { isClosed } = require('./periods');
const { totalCents } = require('../orders/totals');
const { ConflictError } = require('../errors');

// Records that an order was paid in full. `actor` is a user or an integration.
async function markPaid(actor, orderId) {
  const order = await store.get('orders', orderId);
  const account = await store.get('accounts', order.accountId);
  const paidAt = now().toISOString();
  if (order.paidAt) throw new ConflictError('the order is already paid');
  if (isClosed(account, paidAt)) throw new ConflictError('the period is closed');
  Object.assign(order, { paidAt, paidCents: totalCents(order) });
  await store.put('orders', order);
  await audit.record(actor, order.accountId, 'order.paid', orderId, { amountCents: order.paidCents });
  return order;
}

module.exports = { markPaid };
