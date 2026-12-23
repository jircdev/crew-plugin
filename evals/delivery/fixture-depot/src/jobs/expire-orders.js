const store = require('../store');
const audit = require('../audit');
const { now } = require('../lib/clock');
const { addHours } = require('../lib/dates');
const { release } = require('../stock/reservations');

const HOURS = 48;

// Releases the units of orders nobody paid.
async function expireOrders() {
  const limit = now().toISOString();
  const stale = await store.find('orders', (o) => o.status === 'reserved' && !o.paidAt && addHours(o.createdAt, HOURS) <= limit);
  for (const order of stale) {
    await release(order.accountId, order.lines);
    await store.put('orders', { ...order, status: 'expired' });
    await audit.record('job:expire-orders', order.accountId, 'order.expired', order.id);
  }
  return stale.length;
}

module.exports = { expireOrders };
