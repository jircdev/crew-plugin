const store = require('../store');
const { can } = require('../access');
const { findOrder } = require('./find');
const { cancelOrder } = require('./cancel');
const { requestReturn, WINDOW_DAYS } = require('./returns');
const { now } = require('../lib/clock');
const { withLock } = require('../lib/lock');
const { PermissionError, ConflictError } = require('../errors');

// The one button of the order screen: does what fits the stage of the order.
async function pressCancel(user, id) {
  if (!can(user, 'orders.cancel')) throw new PermissionError('cannot cancel orders');
  return withLock(`order:${id}`, async () => {
    const order = await findOrder(user, id);
    if (order.status === 'cancelled') return { id, result: 'cancelled' };
    if (!['dispatched', 'delivered'].includes(order.status)) {
      await cancelOrder(user, id);
      return { id, result: 'cancelled' };
    }
    const [open] = await store.find('returns', (r) => r.orderId === id && r.status === 'open');
    if (open) return { id, result: 'return_requested', returnId: open.id };
    if (order.deliveredAt && now() - Date.parse(order.deliveredAt) > WINDOW_DAYS * 86400000) throw new ConflictError('the return window has closed');
    return { id, result: 'return_requested', returnId: (await requestReturn(user, id)).id };
  });
}

module.exports = { pressCancel };
