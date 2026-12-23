const NAME = '001-order-currency';

// Orders written before currencies existed take the one of their account.
function up(data) {
  const next = structuredClone(data);
  const currency = Object.fromEntries(next.accounts.map((a) => [a.id, a.currency]));
  for (const order of next.orders) order.currency ??= currency[order.accountId];
  next.migrations = [...new Set([...(next.migrations || []), NAME])];
  return next;
}

module.exports = { up, NAME };
