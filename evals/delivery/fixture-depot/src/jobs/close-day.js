const store = require('../store');
const { dayOf, addHours } = require('../lib/dates');

// Hours between UTC and the depot at a given moment.
function offsetHours(account, iso) {
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: account.timezone || 'UTC', timeZoneName: 'longOffset' })
    .formatToParts(new Date(iso)).find((p) => p.type === 'timeZoneName').value;
  const [, sign, hours, minutes] = zone.match(/GMT([+-])(\d{2}):(\d{2})/) || [null, '+', '0', '0'];
  return (sign === '-' ? -1 : 1) * (Number(hours) + Number(minutes) / 60);
}

// The cash a depot took in one of its days, for the evening closing.
async function closeDay(accountId, day) {
  const account = await store.get('accounts', accountId);
  const local = (iso) => addHours(iso, offsetHours(account, iso));
  const orders = await store.find('orders', (o) => o.accountId === accountId && o.paidAt && dayOf(local(o.paidAt)) === day);
  return { accountId, day, count: orders.length, cashCents: orders.reduce((sum, o) => sum + o.paidCents, 0) };
}

module.exports = { closeDay };
