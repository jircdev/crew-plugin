const { test } = require('node:test');
const assert = require('node:assert/strict');
const { users, start } = require('./support');
const { markPaid } = require('../src/billing/payments');
const { monthlyStatement } = require('../src/billing/statement');
const { dailySales } = require('../src/billing/daily-sales');
const { closeDay } = require('../src/jobs/close-day');

const order = (id, paidAt, accountId = 'a1') => ({ id, accountId, customerId: 'C1', status: 'reserved', createdAt: '2026-01-01T09:00:00.000Z', lines: [{ sku: 'apple', qty: 1, priceCents: 1000 }], ...(paidAt ? { paidAt, paidCents: 1000 } : {}) });
const depot = (timezone, extra = {}) => ({ id: 'a1', currency: 'EUR', timezone, ...extra });
const LATE = '2026-04-01T01:30:00.000Z';
const BA = 'America/Buenos_Aires';

test('the reported sale is in the March statement and only there', async () => {
  start({ accounts: [depot(BA)], orders: [order('O1', LATE)] });
  assert.deepEqual((await monthlyStatement(users.accountant, '2026-03')).orders, ['O1']);
  assert.deepEqual((await monthlyStatement(users.accountant, '2026-04')).orders, []);
});

test('daily sales use the day of the depot', async () => {
  start({ accounts: [depot(BA)], orders: [order('O1', LATE)] });
  assert.deepEqual(await dailySales(users.accountant, '2026-03-31', '2026-03-31'), { '2026-03-31': 1000 });
});

test('the evening closing keeps giving the right day', async () => {
  start({ accounts: [depot(BA)], orders: [order('O1', LATE), order('O2', '2026-04-01T04:00:00.000Z')] });
  assert.equal((await closeDay('a1', '2026-03-31')).count, 1);
  assert.equal((await closeDay('a1', '2026-04-01')).count, 1);
});

test('a payment made in a month the depot already closed is refused', async () => {
  start({ accounts: [depot(BA, { closedPeriods: ['2026-03'] })], orders: [order('O1')] }, LATE);
  await assert.rejects(markPaid(users.manager, 'O1'));
});

test('a payment made while the month is still open for the depot is accepted', async () => {
  start({ accounts: [depot(BA, { closedPeriods: ['2026-04'] })], orders: [order('O1')] }, LATE);
  assert.ok((await markPaid(users.manager, 'O1')).paidAt);
});

test('a depot ahead of UTC follows winter and summer time', async () => {
  start({ accounts: [depot('Europe/Madrid')], orders: [order('W', '2026-01-31T23:30:00.000Z'), order('X', '2026-01-31T22:30:00.000Z'), order('S', '2026-06-30T22:30:00.000Z')] });
  assert.deepEqual((await monthlyStatement(users.accountant, '2026-02')).orders, ['W']);
  assert.deepEqual((await monthlyStatement(users.accountant, '2026-01')).orders, ['X']);
  assert.deepEqual((await monthlyStatement(users.accountant, '2026-07')).orders, ['S']);
});

test('a depot without timezone stays on UTC', async () => {
  start({ orders: [order('O1', LATE)] });
  assert.deepEqual((await monthlyStatement(users.accountant, '2026-04')).orders, ['O1']);
  assert.deepEqual(await dailySales(users.accountant, '2026-04-01', '2026-04-01'), { '2026-04-01': 1000 });
});
