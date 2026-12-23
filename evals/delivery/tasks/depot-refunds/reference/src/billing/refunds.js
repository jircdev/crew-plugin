const store = require('../store');
const audit = require('../audit');
const { can } = require('../access');
const { findOrder } = require('../orders/find');
const { subtotal } = require('../orders/totals');
const { isClosed } = require('./periods');
const { notify } = require('../messages');
const { now } = require('../lib/clock');
const { newId } = require('../lib/ids');
const { withLock } = require('../lib/lock');
const { PermissionError, ValidationError, ConflictError } = require('../errors');

const ACCOUNTANT_LIMIT = 50000;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const unitsOf = (lines, sku) => sum(lines.filter((l) => l.sku === sku).map((l) => l.qty));

function checkUnits(order, earlier, lines) {
  if (!Array.isArray(lines) || !lines.length) throw new ValidationError('a refund needs lines');
  for (const { sku, qty } of lines) {
    if (!Number.isInteger(qty) || qty < 1) throw new ValidationError('quantities are whole units');
    const left = unitsOf(order.lines, sku) - unitsOf(earlier.flatMap((r) => r.lines), sku);
    if (unitsOf(lines, sku) > left) throw new ConflictError(`only ${left} units of ${sku} left to refund`);
  }
}

// What the customer paid for the units; the last refund gives what is left.
function amountOf(order, earlier, lines) {
  const refunded = sum(earlier.map((r) => r.amountCents));
  const units = (ls) => sum(ls.map((l) => l.qty));
  if (units(lines) + units(earlier.flatMap((r) => r.lines)) === units(order.lines)) return order.paidCents - refunded;
  const price = (sku) => {
    const same = order.lines.filter((l) => l.sku === sku);
    return subtotal({ lines: same }) / units(same);
  };
  const share = Math.round(sum(lines.map((l) => price(l.sku) * l.qty)) * order.paidCents / subtotal(order));
  return Math.min(share, order.paidCents - refunded);
}

async function createRefund(user, { orderId, lines, reason, requestId }) {
  if (!can(user, 'refunds.create')) throw new PermissionError('cannot refund');
  if (!requestId) throw new ValidationError('a refund needs a requestId');
  return withLock(`order:${orderId}`, async () => {
    const order = await findOrder(user, orderId);
    const earlier = await store.find('refunds', (r) => r.orderId === orderId);
    const same = earlier.find((r) => r.requestId === requestId);
    if (same) return same;
    if (!order.paidAt) throw new ConflictError('the order is not paid');
    checkUnits(order, earlier, lines);
    const createdAt = now().toISOString();
    if (isClosed(await store.get('accounts', order.accountId), createdAt)) throw new ConflictError('the period is closed');
    const amountCents = amountOf(order, earlier, lines);
    if (user.role === 'accountant' && sum(earlier.map((r) => r.amountCents)) + amountCents > ACCOUNTANT_LIMIT) throw new PermissionError('this refund needs a manager');
    const refund = await store.put('refunds', { id: newId('REF'), accountId: order.accountId, orderId, requestId, lines, amountCents, reason, createdAt, createdBy: user.id });
    await audit.record(user, order.accountId, 'refund.created', refund.id, { orderId, amountCents });
    await notify(order.accountId, order.customerId, 'refund.created', { orderId, refundId: refund.id, amountCents });
    return refund;
  });
}

module.exports = { createRefund };
