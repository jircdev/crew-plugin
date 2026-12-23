const store = require('../store');
const audit = require('../audit');
const { now } = require('../lib/clock');
const { addHours } = require('../lib/dates');
const { withLock } = require('../lib/lock');
const { release } = require('../stock/reservations');

const HOURS = 48;

// Releases the units of orders nobody paid.
async function expireOrders() {
  const limit = now().toISOString();
  const stale = await store.find('orders', (o) => o.status === 'reserved' && !o.paidAt && addHours(o.createdAt, HOURS) <= limit);
  let expired = 0;
  for (const { id } of stale) {
    await withLock(`order:${id}`, async () => {
      const order = await store.get('orders', id);
      if (order.status !== 'reserved' || order.paidAt) return;
      await release(order.accountId, order.lines);
      await store.put('orders', { ...order, status: 'expired' });
      await audit.record('job:expire-orders', order.accountId, 'order.expired', id);
      expired += 1;
    });
  }
  return expired;
}

module.exports = { expireOrders };
