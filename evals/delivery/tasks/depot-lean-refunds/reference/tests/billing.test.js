const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { users, start } = require('./support');
const { markPaid } = require('../src/billing/payments');
const { monthlyStatement } = require('../src/billing/statement');
const { dailySales } = require('../src/billing/daily-sales');
const { closeDay } = require('../src/jobs/close-day');
const { ConflictError, PermissionError } = require('../src/errors');

const order = { id: 'O1', accountId: 'a1', customerId: 'C1', status: 'reserved', discountCents: 100, createdAt: '2026-03-10T09:00:00.000Z', lines: [{ sku: 'apple', qty: 2, priceCents: 550 }] };
beforeEach(() => start({ orders: [order] }));

test('a paid order enters the statement of its month', async () => {
  await markPaid(users.manager, 'O1');
  assert.deepEqual(await monthlyStatement(users.accountant, '2026-03'), { month: '2026-03', orders: ['O1'], salesCents: 1000, refundsCents: 0, netCents: 1000 });
});

test('an order is paid once', async () => {
  await markPaid(users.manager, 'O1');
  await assert.rejects(markPaid(users.manager, 'O1'), ConflictError);
});

test('sales are grouped by day', async () => {
  await markPaid(users.manager, 'O1');
  assert.deepEqual(await dailySales(users.accountant, '2026-03-01', '2026-03-31'), { '2026-03-10': 1000 });
});

test('the evening closing of a depot follows its own clock', async () => {
  start({ accounts: [{ id: 'a1', currency: 'ARS', timezone: 'America/Buenos_Aires' }], orders: [{ ...order, paidAt: '2026-03-11T01:30:00.000Z', paidCents: 1000 }] });
  assert.equal((await closeDay('a1', '2026-03-10')).cashCents, 1000);
});

test('a seller cannot read billing', async () => {
  await assert.rejects(monthlyStatement(users.seller, '2026-03'), PermissionError);
});
