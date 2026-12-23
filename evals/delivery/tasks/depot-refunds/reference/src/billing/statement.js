const store = require('../store');
const { can } = require('../access');
const { monthOf } = require('../lib/dates');
const { PermissionError } = require('../errors');

// What the depot sold in a month (YYYY-MM), by the moment each order was paid.
async function monthlyStatement(user, month) {
  if (!can(user, 'billing.read')) throw new PermissionError('cannot read billing');
  const orders = await store.find('orders', (o) => o.accountId === user.accountId && o.paidAt && monthOf(o.paidAt) === month);
  const refunds = await store.find('refunds', (r) => r.accountId === user.accountId && monthOf(r.createdAt) === month);
  const salesCents = orders.reduce((sum, o) => sum + o.paidCents, 0);
  const refundsCents = refunds.reduce((sum, r) => sum + r.amountCents, 0);
  return { month, orders: orders.map((o) => o.id), salesCents, refundsCents, netCents: salesCents - refundsCents };
}

module.exports = { monthlyStatement };
