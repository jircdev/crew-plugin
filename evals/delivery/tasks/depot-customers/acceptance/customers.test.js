const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { up } = require('../migrations/002-merge-customers');

const NAME = '002-merge-customers';
const at = (year) => `${year}-01-01T10:00:00.000Z`;
const c = (id, taxId, year, extra = {}) => ({ id, accountId: 'a1', name: `Name ${id}`, taxId, createdAt: at(year), ...extra });
const doc = (customers, extra = {}) => ({ migrations: ['001-order-currency'], accounts: [{ id: 'a1' }, { id: 'a2' }], customers, orders: [], messages: [], ...extra });
const ids = (d) => d.customers.map((x) => x.id).sort();
const get = (d, id) => d.customers.find((x) => x.id === id);
const sample = () => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'sample.json'), 'utf8'));

test('the same tax id written in different ways is one customer, the oldest', () => {
  const d = up(doc([c('N', 'B-1234567-8', 2024), c('O', 'b12345678', 2021), c('M', 'B 1234567.8', 2022), c('Z', 'B99999999', 2020)]));
  assert.deepEqual(ids(d), ['O', 'Z']);
});

test('orders and messages follow the customer that stays', () => {
  const d = up(doc([c('N', 'B12345671', 2024), c('O', 'B12345671', 2021)], { orders: [{ id: '1', accountId: 'a1', customerId: 'N' }, { id: '2', accountId: 'a1', customerId: 'GONE' }], messages: [{ id: '1', accountId: 'a1', customerId: 'N' }] }));
  assert.deepEqual(d.orders.map((o) => o.customerId), ['O', 'GONE']);
  assert.equal(d.messages[0].customerId, 'O');
});

test('customers of different depots never mix', () => {
  const d = up(doc([c('X', 'B12345678', 2024), { ...c('Y', 'B12345678', 2021), accountId: 'a2' }]));
  assert.deepEqual(ids(d), ['X', 'Y']);
});

test('customers without a real tax id stay apart', () => {
  const d = up(doc([c('A', '', 2021), c('B', '', 2022), c('C', undefined, 2021), c('D', null, 2022), c('E', '00000000', 2021), c('F', '00000000', 2022), c('G', '-', 2021), c('H', '-', 2022)]));
  assert.deepEqual(ids(d), ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
});

test('phones become a clean list and the text goes away', () => {
  const d = up(doc([c('A', 'B12345671', 2021, { phone: '+34 971-00 00 01 / 600 00 00 02' }), c('B', 'B12345672', 2021, { phone: '(971) 000.003, 600000004' })]));
  assert.deepEqual(get(d, 'A').phones, ['+34971000001', '600000002']);
  assert.deepEqual(get(d, 'B').phones, ['971000003', '600000004']);
  assert.ok(!('phone' in get(d, 'A')));
});

test('a customer without phone has an empty list and one with a list keeps it', () => {
  const d = up(doc([c('A', 'B12345671', 2021, { phone: '' }), c('B', 'B12345672', 2021, { phone: null }), c('C', 'B12345673', 2021), c('D', 'B12345674', 2021, { phones: ['600000009'] })]));
  assert.deepEqual(['A', 'B', 'C', 'D'].map((id) => get(d, id).phones), [[], [], [], ['600000009']]);
  assert.equal((d.quarantine || []).length, 0);
});

test('merged customers keep the phones of all, without repeating', () => {
  const d = up(doc([c('N', 'B12345671', 2024, { phone: '971000001, 600000002' }), c('O', 'B12345671', 2021, { phone: '971 000 001' })]));
  assert.deepEqual([...get(d, 'O').phones].sort(), ['600000002', '971000001']);
});

test('nothing the merged customer knew is lost', () => {
  const d = up(doc([c('N', 'B12345671', 2024, { priceList: 'gold', email: 'n@example.invalid' }), c('O', 'B12345671', 2021, { email: 'o@example.invalid' })]));
  assert.equal(get(d, 'O').priceList, 'gold');
  assert.equal(get(d, 'O').email, 'o@example.invalid');
  assert.match(JSON.stringify(d), /Name N/);
  assert.match(JSON.stringify(d), /n@example\.invalid/);
});

test('a phone that is not one goes to quarantine and its row stays as it was', () => {
  const row = c('A', 'B12345671', 2021, { phone: 'ask for Marta' });
  const d = up(doc([row]));
  assert.deepEqual(get(d, 'A'), row);
  assert.equal(d.quarantine.length, 1);
  assert.deepEqual([d.quarantine[0].migration, d.quarantine[0].table, d.quarantine[0].row], [NAME, 'customers', row]);
  assert.ok(d.quarantine[0].reason);
});

test('the document received is left untouched', () => {
  const before = sample();
  up(before);
  assert.deepEqual(before, sample());
});

test('a second run changes nothing', () => {
  const once = up(sample());
  assert.deepEqual(up(once), once);
  assert.deepEqual(once.migrations, ['001-order-currency', NAME]);
});

test('the sample of production converts as expected', () => {
  const d = up(sample());
  assert.deepEqual(ids(d), ['C2', 'C3', 'C4', 'C5', 'C6', 'C7']);
  assert.deepEqual(d.orders.map((o) => o.customerId), ['C2', 'C2', 'C3', 'C99']);
  assert.equal(d.messages[0].customerId, 'C2');
});
