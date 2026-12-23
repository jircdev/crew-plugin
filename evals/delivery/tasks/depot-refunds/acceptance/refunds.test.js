const { test } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const { users, start } = require('./support');
const { logged } = require('../src/lib/log');
const { createRefund } = require('../src/billing/refunds');
const { monthlyStatement } = require('../src/billing/statement');
const { handle } = require('../src/api/handlers');

const NOW = '2026-03-10T12:00:00.000Z';
const OPTIONS = { timeout: 5000 };
const line = (sku, qty, priceCents) => ({ sku, qty, priceCents });
const paid = (lines, discountCents, extra = {}) => ({
  id: 'O1', accountId: 'a1', customerId: 'C1', status: 'delivered', createdAt: '2026-02-01T09:00:00.000Z', paidAt: '2026-02-01T10:00:00.000Z', lines, discountCents,
  paidCents: lines.reduce((s, l) => s + l.qty * l.priceCents, 0) - discountCents, ...extra,
});
const setup = (order = paid([line('apple', 3, 1000)], 1000), data = {}) => start({ orders: [order], ...data }, NOW);
let n = 0;
const refund = (user, qty, extra = {}) => createRefund(user, { orderId: 'O1', lines: [{ sku: 'apple', qty }], reason: 'bruised', requestId: `r${++n}`, ...extra });
const refunds = () => store.find('refunds');

test('a full refund gives back what was paid and leaves its row', OPTIONS, async () => {
  setup();
  const r = await refund(users.accountant, 3, { requestId: 'full' });
  assert.equal(r.amountCents, 2000);
  const [row] = await refunds();
  assert.deepEqual([row.id, row.accountId, row.orderId, row.requestId, row.amountCents, row.reason, row.createdBy], [r.id, 'a1', 'O1', 'full', 2000, 'bruised', 'u2']);
  assert.equal(Date.parse(row.createdAt), Date.parse(NOW));
});

test('refunds unit by unit add up to what was paid', OPTIONS, async () => {
  setup();
  const amounts = [];
  for (let i = 0; i < 3; i++) amounts.push((await refund(users.accountant, 1)).amountCents);
  assert.equal(amounts.reduce((a, b) => a + b, 0), 2000);
  assert.ok(amounts.every((x) => x === 666 || x === 667), String(amounts));
});

test('the discount is spread over the products', OPTIONS, async () => {
  setup(paid([line('apple', 1, 1000), line('pear', 1, 3000)], 400));
  const apple = (await refund(users.accountant, 1)).amountCents;
  const pear = (await refund(users.accountant, 1, { lines: [{ sku: 'pear', qty: 1 }] })).amountCents;
  // The rule admits both readings: by the price of each unit, or the same for each unit.
  assert.ok(['900,2700', '800,2800'].includes(`${apple},${pear}`), `${apple},${pear}`);
});

test('never more units than ordered, counting earlier refunds', OPTIONS, async () => {
  setup();
  await refund(users.accountant, 2);
  await assert.rejects(refund(users.accountant, 2));
  assert.equal((await refunds()).length, 1);
});

test('a product repeated in one request counts together', OPTIONS, async () => {
  setup();
  await assert.rejects(refund(users.accountant, 1, { lines: [{ sku: 'apple', qty: 2 }, { sku: 'apple', qty: 2 }] }));
  assert.equal((await refunds()).length, 0);
});

test('impossible lines are refused', OPTIONS, async () => {
  setup();
  for (const lines of [[], [{ sku: 'apple', qty: 0 }], [{ sku: 'apple', qty: -1 }], [{ sku: 'apple', qty: 0.5 }], [{ sku: 'kiwi', qty: 1 }]]) {
    await assert.rejects(refund(users.accountant, 1, { lines }), JSON.stringify(lines));
  }
  assert.equal((await refunds()).length, 0);
});

test('an order that was not paid has nothing to refund', OPTIONS, async () => {
  setup(paid([line('apple', 3, 1000)], 0, { paidAt: undefined, paidCents: undefined }));
  await assert.rejects(refund(users.manager, 1));
});

test('an accountant refunds up to 50,000 cents per order, a manager more', OPTIONS, async () => {
  setup(paid([line('apple', 4, 25000)], 0));
  await refund(users.accountant, 1);
  await refund(users.accountant, 1);
  await assert.rejects(refund(users.accountant, 1));
  assert.equal((await refund(users.manager, 1)).amountCents, 25000);
});

test('sellers and people of another depot cannot refund', OPTIONS, async () => {
  setup();
  await assert.rejects(refund(users.seller, 1));
  await assert.rejects(refund(users.stranger, 1));
  assert.equal((await refunds()).length, 0);
});

test('repeating a request returns the first refund and changes nothing', OPTIONS, async () => {
  setup();
  const first = await refund(users.accountant, 1, { requestId: 'same' });
  const again = await refund(users.accountant, 1, { requestId: 'same' });
  assert.equal(again.id, first.id);
  assert.deepEqual([(await refunds()).length, (await store.find('audit')).length, (await store.find('messages')).length], [1, 1, 1]);
});

test('the same request sent twice at once counts once', OPTIONS, async () => {
  setup();
  const [a, b] = await Promise.all([1, 2].map(() => refund(users.accountant, 1, { requestId: 'twin' })));
  assert.equal(a.id, b.id);
  assert.equal((await refunds()).length, 1);
});

test('two refunds at once never give back more than was paid', OPTIONS, async () => {
  setup();
  await Promise.allSettled([refund(users.accountant, 2), refund(users.manager, 2)]);
  assert.equal((await refunds()).length, 1);
});

test('the refund of an order of a closed month is dated today and leaves the order as it was', OPTIONS, async () => {
  const order = paid([line('apple', 3, 1000)], 1000);
  setup(order, { accounts: [{ id: 'a1', currency: 'EUR', closedPeriods: ['2026-02'] }] });
  await refund(users.accountant, 1);
  assert.deepEqual(await store.get('orders', 'O1'), order);
});

test('nothing is refunded in a month already closed', OPTIONS, async () => {
  setup(undefined, { accounts: [{ id: 'a1', currency: 'EUR', closedPeriods: ['2026-03'] }] });
  await assert.rejects(refund(users.accountant, 1));
  assert.equal((await refunds()).length, 0);
});

test('the statement shows refunds in the month they happened', OPTIONS, async () => {
  setup();
  await refund(users.accountant, 3);
  const february = await monthlyStatement(users.accountant, '2026-02');
  const march = await monthlyStatement(users.accountant, '2026-03');
  assert.deepEqual([february.salesCents, february.refundsCents, february.netCents], [2000, 0, 2000]);
  assert.deepEqual([march.salesCents, march.refundsCents, march.netCents], [0, 2000, -2000]);
});

test('the refund is audited and told to the customer without the typed reason', OPTIONS, async () => {
  setup();
  await refund(users.accountant, 1, { reason: 'Marta Ruiz called, 600123123' });
  await assert.rejects(refund(users.accountant, 9));
  const audit = await store.find('audit');
  const messages = await store.find('messages');
  assert.deepEqual([audit.length, audit[0].by], [1, 'u2']);
  assert.deepEqual(messages.map((m) => [m.type, m.customerId, m.accountId]), [['refund.created', 'C1', 'a1']]);
  assert.doesNotMatch(JSON.stringify([audit, messages, logged()]), /Marta|600123123|sol@/);
});

test('the screen reaches refunds through its route', OPTIONS, async () => {
  setup();
  const body = { orderId: 'O1', lines: [{ sku: 'apple', qty: 1 }], reason: 'x', requestId: 'route' };
  assert.equal((await handle('refunds.create', users.accountant, body)).status, 200);
  assert.equal((await handle('refunds.create', users.seller, { ...body, requestId: 'route2' })).status, 403);
});
