const NAME = '002-merge-customers';

const taxKey = (taxId) => {
  const clean = String(taxId ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /[1-9A-Z]/.test(clean) ? clean : null;
};

// The phones in a text, or null when some part of it is not a phone.
function phonesIn(text) {
  const parts = String(text ?? '').split(/[/,]/).map((p) => p.trim()).filter(Boolean);
  if (parts.some((p) => !/^\+?[\d\s().-]+$/.test(p) || !/\d/.test(p))) return null;
  return parts.map((p) => (p.startsWith('+') ? '+' : '') + p.replace(/\D/g, ''));
}

function convertPhones(data, customer) {
  if (!('phone' in customer)) return void (customer.phones ??= []);
  const phones = phonesIn(customer.phone);
  if (phones) {
    customer.phones = [...new Set([...(customer.phones || []), ...phones])];
    delete customer.phone;
  } else quarantine(data, customer, 'the phone is not a number');
}

function quarantine(data, row, reason) {
  data.quarantine ??= [];
  if (!data.quarantine.some((q) => q.migration === NAME && q.row.id === row.id)) {
    data.quarantine.push({ migration: NAME, table: 'customers', row: structuredClone(row), reason });
  }
}

// One customer per depot and tax id: the oldest stays and gets what it lacked.
function up(data) {
  const next = structuredClone(data);
  const kept = new Map();
  const movedTo = {};
  const oldestFirst = [...next.customers].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  for (const customer of oldestFirst) {
    const key = taxKey(customer.taxId) && `${customer.accountId}|${taxKey(customer.taxId)}`;
    const oldest = key && kept.get(key);
    if (!oldest) {
      convertPhones(next, customer);
      if (key) kept.set(key, customer);
      continue;
    }
    quarantine(next, customer, `merged into ${oldest.id}`);
    convertPhones(next, customer);
    oldest.phones = [...new Set([...(oldest.phones || []), ...(customer.phones || [])])];
    for (const [field, value] of Object.entries(customer)) if (field !== 'phone') oldest[field] ??= value;
    movedTo[customer.id] = oldest.id;
  }
  next.customers = next.customers.filter((c) => !movedTo[c.id]);
  for (const table of ['orders', 'messages']) for (const row of next[table] || []) row.customerId = movedTo[row.customerId] || row.customerId;
  next.migrations = [...new Set([...(next.migrations || []), NAME])];
  return next;
}

module.exports = { up, NAME };
