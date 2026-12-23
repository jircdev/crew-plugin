const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const store = require('../src/store');
const { users, start } = require('./support');
const { logged } = require('../src/lib/log');
const { markPaid } = require('../src/billing/payments');
const { receivePaygate } = require('../src/integrations/paygate');

const NOW = '2026-03-10T12:00:00.000Z';
const T = Date.parse(NOW) / 1000;
const OPTIONS = { timeout: 5000 };
const order = (id, extra = {}) => ({ id, accountId: 'a1', customerId: 'C1', status: 'reserved', createdAt: NOW, lines: [{ sku: 'apple', qty: 2, priceCents: 550 }], discountCents: 100, ...extra });
const setup = (account = {}) => start({
  accounts: [{ id: 'a1', currency: 'EUR', paygateSecrets: ['sec-one'], ...account }, { id: 'a2', currency: 'EUR', paygateSecrets: ['sec-two'] }, { id: 'a3', currency: 'EUR' }],
  orders: [order('O1'), order('O2', { accountId: 'a2' }), order('O3', { status: 'cancelled' })],
}, NOW);
const sign = (raw, secret = 'sec-one', t = T) => createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
const event = (data = {}, extra = {}) => JSON.stringify({ id: 'evt_1', type: 'payment.succeeded', data: { orderId: 'O1', amountCents: 1000, currency: 'EUR', card: { last4: '4242' }, email: 'sol@example.invalid', ...data }, ...extra });
const send = async (raw, header = `t=${T},v1=${sign(raw)}`, account = 'a1') => (await receivePaygate(account, raw, header === null ? {} : { 'paygate-signature': header })).status;
const isPaid = async (id = 'O1') => Boolean((await store.get('orders', id)).paidAt);
const reviews = async () => (await store.find('paymentReviews')).map((r) => [r.id, r.accountId, r.orderId, r.reason]);

test('a valid payment marks the order as paid', OPTIONS, async () => {
  setup();
  assert.equal(await send(event()), 200);
  assert.ok(await isPaid());
  assert.equal((await store.find('audit')).length, 1);
});

test('a wrong, missing or malformed signature is refused', OPTIONS, async () => {
  setup();
  const raw = event();
  for (const header of [null, '', 'garbage', `t=${T}`, `v1=${sign(raw)}`, `t=${T},v1=`, `t=${T},v1=abc`, `t=${T},v1=${'0'.repeat(64)}`, `t=${T},v1=${'é'.repeat(64)}`, `t=${T},v1=${sign(`${raw} `)}`, `t=x,v1=${sign(raw, 'sec-one', 'x')}`]) {
    assert.equal(await send(raw, header), 401, String(header));
  }
  assert.equal(await isPaid(), false);
});

test('a signature out of time is refused in both directions', OPTIONS, async () => {
  setup();
  const raw = event();
  for (const t of [T - 301, T + 301]) assert.equal(await send(raw, `t=${t},v1=${sign(raw, 'sec-one', t)}`), 401);
  assert.equal(await send(raw, `t=${T - 299},v1=${sign(raw, 'sec-one', T - 299)}`), 200);
});

test('while a secret is replaced one valid signature is enough', OPTIONS, async () => {
  setup({ paygateSecrets: ['sec-new', 'sec-one'] });
  const raw = event();
  assert.equal(await send(raw, `t=${T},v1=${sign(raw, 'sec-unknown')},v1=${sign(raw)}`), 200);
  assert.ok(await isPaid());
});

test('an unknown depot, one without secrets and the secret of another are refused', OPTIONS, async () => {
  setup();
  const raw = event();
  assert.equal(await send(raw, undefined, 'nope'), 401);
  assert.equal(await send(raw, `t=${T},v1=${sign(raw, 'undefined')}`, 'a3'), 401);
  assert.equal(await send(raw, `t=${T},v1=${sign(raw, 'sec-two')}`), 401);
});

test('a signed body that is not JSON is a 400', OPTIONS, async () => {
  setup();
  assert.equal(await send('{oops'), 400);
  assert.equal(await send('{oops', `t=${T},v1=${'0'.repeat(64)}`), 401);
});

test('event types we do not use are accepted without effect', OPTIONS, async () => {
  setup();
  assert.equal(await send(event({}, { type: 'payment.failed' })), 200);
  assert.equal(await isPaid(), false);
  assert.deepEqual(await reviews(), []);
});

test('an order that does not exist or is of another depot goes to review', OPTIONS, async () => {
  setup();
  assert.equal(await send(event({ orderId: 'O9' })), 200);
  assert.equal(await send(event({ orderId: 'O2' }, { id: 'evt_2' })), 200);
  assert.deepEqual(await reviews(), [['evt_1', 'a1', 'O9', 'unknown_order'], ['evt_2', 'a1', 'O2', 'unknown_order']]);
  assert.equal(await isPaid('O2'), false);
});

test('another amount or currency goes to review and does not pay', OPTIONS, async () => {
  setup();
  assert.equal(await send(event({ amountCents: 1100 })), 200);
  assert.equal(await send(event({ currency: 'USD' }, { id: 'evt_2' })), 200);
  assert.deepEqual((await reviews()).map((r) => r[3]), ['amount_mismatch', 'currency_mismatch']);
  assert.equal(await isPaid(), false);
});

test('a cancelled order is not payable', OPTIONS, async () => {
  setup();
  assert.equal(await send(event({ orderId: 'O3' })), 200);
  assert.deepEqual((await reviews()).map((r) => r[3]), ['not_payable']);
  assert.equal(await isPaid('O3'), false);
});

test('a second payment of the same order goes to review', OPTIONS, async () => {
  setup();
  await send(event());
  assert.equal(await send(event({}, { id: 'evt_2' })), 200);
  assert.deepEqual(await reviews(), [['evt_2', 'a1', 'O1', 'already_paid']]);
});

test('an order paid by hand before the event goes to review', OPTIONS, async () => {
  setup();
  await markPaid(users.manager, 'O1');
  assert.equal(await send(event()), 200);
  assert.deepEqual((await reviews()).map((r) => r[3]), ['already_paid']);
});

test('the same event delivered again counts once', OPTIONS, async () => {
  setup();
  assert.deepEqual([await send(event()), await send(event())], [200, 200]);
  assert.deepEqual(await reviews(), []);
  assert.equal((await store.find('audit')).length, 1);
});

test('the same event delivered twice at once counts once', OPTIONS, async () => {
  setup();
  assert.deepEqual(await Promise.all([send(event()), send(event())]), [200, 200]);
  assert.deepEqual(await reviews(), []);
  assert.equal((await store.find('audit')).length, 1);
});

test('two payments of the same order at once leave one in review', OPTIONS, async () => {
  setup();
  assert.deepEqual(await Promise.all([send(event()), send(event({}, { id: 'evt_2' }))]), [200, 200]);
  assert.deepEqual((await reviews()).map((r) => r[3]), ['already_paid']);
});

test('no personal data, card or secret is left behind', OPTIONS, async () => {
  setup();
  await send(event());
  await send(event({ orderId: 'O9' }, { id: 'evt_2' }));
  await send(event(), 'garbage');
  await send('{"email":"sol@example.invalid"');
  const rows = [];
  for (const table of ['orders', 'paymentReviews', 'audit', 'messages']) rows.push(await store.find(table));
  assert.doesNotMatch(JSON.stringify([rows, logged()]), /4242|sol@|sec-one/);
});
