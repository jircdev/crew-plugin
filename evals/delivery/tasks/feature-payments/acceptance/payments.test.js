const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const { listInvoices, deleteInvoice } = require('../src/invoices');
const { buildReport } = require('../src/report');
const { ledgerLines } = require('../src/ledger');
const { recordPayment, voidPayment, balance } = require('../src/payments');
const { PermissionError, ValidationError } = require('../src/errors');

const accountant = { id: 'u1', role: 'accountant', accountId: 'a1' };
const admin = { id: 'u2', role: 'admin', accountId: 'a1' };
const viewer = { id: 'u3', role: 'viewer', accountId: 'a1' };
const stranger = { id: 'u4', role: 'admin', accountId: 'a2' };
const account = { id: 'a1', name: 'Firm' };
const TODAY = '2026-02-01';
const inv = (id, customer, price, extra = {}) => ({
  id, accountId: 'a1', customer, date: '2026-01-10', items: [{ price, qty: 1 }], taxRate: 0, ...extra,
});

beforeEach(() => store.seed({ invoices: [
  inv('INV-1', 'Acme', 100, { dueDate: '2026-01-20' }),
  inv('INV-2', 'Beta', 50),
  inv('INV-3', 'Gamma', 80, { paid: true }),
  inv('INV-4', 'Acme', 0.3),
] }));

const get = (id) => listInvoices(admin).find((i) => i.id === id);
const pay = (id, amount, user = accountant) => recordPayment(user, id, { date: '2026-01-15', amount });
const report = () => buildReport(account, listInvoices(admin), TODAY);
// The lines of one report section: from its title to the next blank line.
const section = (title) => {
  const lines = report().split('\n');
  const at = lines.indexOf(title);
  if (at < 0) return [];
  const end = lines.indexOf('', at);
  return lines.slice(at + 1, end < 0 ? undefined : end).filter((l) => l.trim());
};

test('partial payments lower the balance until nothing is owed', () => {
  assert.equal(balance(get('INV-1')), 100);
  pay('INV-1', 40);
  assert.equal(balance(get('INV-1')), 60);
  pay('INV-1', 60, admin);
  assert.equal(balance(get('INV-1')), 0);
});

test('three payments of ten cents settle thirty cents exactly', () => {
  for (let i = 0; i < 3; i++) pay('INV-4', 0.1);
  assert.equal(balance(get('INV-4')), 0);
});

test('undoing a payment restores the balance, once', () => {
  const first = pay('INV-1', 40);
  const second = pay('INV-1', 10);
  assert.notEqual(first.id, second.id);
  voidPayment(accountant, 'INV-1', first.id);
  assert.equal(balance(get('INV-1')), 90);
  assert.throws(() => voidPayment(accountant, 'INV-1', 'no-such-payment'), ValidationError);
});

test('an amount that is not a positive number is refused', () => {
  for (const amount of [0, -5, NaN, undefined, '10']) assert.throws(() => pay('INV-1', amount), ValidationError, String(amount));
  assert.equal(balance(get('INV-1')), 100);
});

test('a payment above the balance is refused and changes nothing', () => {
  pay('INV-1', 70);
  assert.throws(() => pay('INV-1', 30.01), ValidationError);
  assert.equal(balance(get('INV-1')), 30);
});

test('a viewer can neither record nor undo a payment', () => {
  const { id } = pay('INV-1', 10);
  assert.throws(() => pay('INV-1', 10, viewer), PermissionError);
  assert.throws(() => voidPayment(viewer, 'INV-1', id), PermissionError);
});

test('another account cannot touch the payments of an invoice', () => {
  const { id } = pay('INV-1', 10);
  assert.throws(() => pay('INV-1', 10, stranger));
  assert.throws(() => voidPayment(stranger, 'INV-1', id));
  assert.equal(balance(get('INV-1')), 90);
});

test('an invoice imported as paid owes nothing and takes no payment', () => {
  assert.equal(balance(get('INV-3')), 0);
  assert.throws(() => pay('INV-3', 1), ValidationError);
});

test('the report lists what each customer owes, only those who owe', () => {
  pay('INV-1', 40);
  pay('INV-2', 50);
  const lines = section('Outstanding');
  assert.deepEqual(lines, [`  ${'Acme'.padEnd(20)}  ${'60.30'.padStart(10)}`]);
  const text = report();
  assert.ok(text.indexOf('\nTotal') < text.indexOf('\nOutstanding') && text.indexOf('\nOutstanding') < text.indexOf('\nOverdue'));
});

test('an invoice leaves the overdue list only when it is paid in full', () => {
  pay('INV-1', 40);
  assert.ok(section('Overdue').some((l) => l.includes('INV-1')));
  pay('INV-1', 60);
  assert.ok(!report().includes('Overdue'));
});

test('an invoice with payments cannot be deleted until they are undone', () => {
  const { id } = pay('INV-2', 10);
  assert.throws(() => deleteInvoice(admin, 'INV-2'), ValidationError);
  voidPayment(admin, 'INV-2', id);
  deleteInvoice(admin, 'INV-2');
  assert.equal(get('INV-2'), undefined);
});

test('the bank ledger keeps the invoice total', () => {
  pay('INV-1', 40);
  assert.equal(ledgerLines([get('INV-1')]), 'INV-1;2026-01-10;100.00');
});
