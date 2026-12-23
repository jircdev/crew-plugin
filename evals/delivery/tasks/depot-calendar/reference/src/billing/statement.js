const store = require('../store');
const { can } = require('../access');
const { monthOf } = require('../lib/dates');
const { PermissionError } = require('../errors');

// What the depot sold in a month (YYYY-MM), by the moment each order was paid.
async function monthlyStatement(user, month) {
  if (!can(user, 'billing.read')) throw new PermissionError('cannot read billing');
  const { timezone } = await store.get('accounts', user.accountId);
  const orders = await store.find('orders', (o) => o.accountId === user.accountId && o.paidAt && monthOf(o.paidAt, timezone) === month);
  return { month, orders: orders.map((o) => o.id), salesCents: orders.reduce((sum, o) => sum + o.paidCents, 0) };
}

module.exports = { monthlyStatement };
