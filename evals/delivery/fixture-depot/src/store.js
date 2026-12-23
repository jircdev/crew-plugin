// Asynchronous store. Rows go in and out as copies. Tests reset it with seed().
const TABLES = ['accounts', 'customers', 'products', 'orders', 'returns', 'refunds', 'paymentReviews', 'audit', 'messages'];
let tables = {};

const wait = () => new Promise((resolve) => setImmediate(resolve));

function seed(data = {}) {
  tables = Object.fromEntries(TABLES.map((t) => [t, new Map((data[t] || []).map((r) => [r.id, structuredClone(r)]))]));
}

async function get(table, id) {
  await wait();
  const row = tables[table].get(id);
  return row ? structuredClone(row) : null;
}

async function find(table, matches = () => true) {
  await wait();
  return [...tables[table].values()].filter(matches).map((r) => structuredClone(r));
}

async function put(table, row) {
  await wait();
  tables[table].set(row.id, structuredClone(row));
  return structuredClone(row);
}

seed();
module.exports = { seed, get, find, put };
