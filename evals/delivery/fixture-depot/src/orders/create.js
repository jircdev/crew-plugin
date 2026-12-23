const store = require('../store');
const audit = require('../audit');
const { can } = require('../access');
const { now } = require('../lib/clock');
const { newId } = require('../lib/ids');
const { reserve } = require('../stock/reservations');
const { PermissionError, ValidationError } = require('../errors');

async function createOrder(user, { customerId, lines, discountCents = 0 }) {
  if (!can(user, 'orders.create')) throw new PermissionError('cannot create orders');
  if (!Array.isArray(lines) || !lines.length) throw new ValidationError('an order needs lines');
  if (lines.some((l) => !Number.isInteger(l.qty) || l.qty < 1)) throw new ValidationError('quantities are whole units');
  await reserve(user.accountId, lines);
  const order = await store.put('orders', {
    id: newId('ORD'), accountId: user.accountId, customerId, lines, discountCents, status: 'reserved', createdAt: now().toISOString(),
  });
  await audit.record(user, user.accountId, 'order.created', order.id);
  return order;
}

module.exports = { createOrder };
