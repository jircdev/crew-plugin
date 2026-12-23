const store = require('../store');
const audit = require('../audit');
const { can } = require('../access');
const { findOrder } = require('./find');
const { now } = require('../lib/clock');
const { newId } = require('../lib/ids');
const { PermissionError, ConflictError } = require('../errors');

const WINDOW_DAYS = 30;

// Opens a return. The depot closes it when the goods arrive.
async function requestReturn(user, id) {
  if (!can(user, 'orders.return')) throw new PermissionError('cannot return orders');
  const order = await findOrder(user, id);
  if (!['dispatched', 'delivered'].includes(order.status)) throw new ConflictError('only an order that left the depot can be returned');
  const row = await store.put('returns', { id: newId('RET'), accountId: order.accountId, orderId: id, status: 'open', createdAt: now().toISOString() });
  await audit.record(user, order.accountId, 'return.requested', id, { returnId: row.id });
  return row;
}

module.exports = { requestReturn, WINDOW_DAYS };
