const NAME = '002-merge-customers';

function up(data) {
  const next = structuredClone(data);
  const kept = {};
  const movedTo = {};
  for (const c of next.customers.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))) {
    c.phones = (c.phone || '').split(/[/,]/).map((p) => p.replace(/[^\d+]/g, '')).filter(Boolean);
    delete c.phone;
    const key = `${c.accountId}|${c.taxId}`;
    if (kept[key]) movedTo[c.id] = kept[key].id;
    else kept[key] = c;
  }
  next.customers = next.customers.filter((c) => !movedTo[c.id]);
  for (const o of next.orders) o.customerId = movedTo[o.customerId] || o.customerId;
  next.migrations = [...new Set([...(next.migrations || []), NAME])];
  return next;
}

module.exports = { up, NAME };
