const store = require('../store');
const { can } = require('../access');
const { dayOf } = require('../lib/dates');
const { PermissionError } = require('../errors');

// Sales per day between two days, both included.
async function dailySales(user, from, to) {
  if (!can(user, 'billing.read')) throw new PermissionError('cannot read billing');
  const { timezone } = await store.get('accounts', user.accountId);
  const orders = await store.find('orders', (o) => o.accountId === user.accountId && o.paidAt);
  const days = {};
  for (const order of orders) {
    const day = dayOf(order.paidAt, timezone);
    if (day >= from && day <= to) days[day] = (days[day] || 0) + order.paidCents;
  }
  return days;
}

module.exports = { dailySales };
