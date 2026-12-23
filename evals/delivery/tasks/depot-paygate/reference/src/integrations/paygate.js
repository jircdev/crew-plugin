const { createHmac, timingSafeEqual } = require('node:crypto');
const store = require('../store');
const { now } = require('../lib/clock');
const { withLock } = require('../lib/lock');
const { totalCents } = require('../orders/totals');
const { markPaid } = require('../billing/payments');

const TOLERANCE = 300;

function signed(account, rawBody, header) {
  const parts = String(header || '').split(',').map((p) => p.trim().split('='));
  const t = (parts.find(([k]) => k === 't') || [])[1];
  if (!/^\d+$/.test(t || '') || Math.abs(now() / 1000 - Number(t)) > TOLERANCE) return false;
  const given = parts.filter(([k, v]) => k === 'v1' && /^[0-9a-f]{64}$/i.test(v || '')).map(([, v]) => Buffer.from(v, 'hex'));
  return (account.paygateSecrets || []).some((secret) => {
    const expected = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest();
    return given.some((g) => timingSafeEqual(g, expected));
  });
}

function problem(account, order, data) {
  if (!order || order.accountId !== account.id) return 'unknown_order';
  if (order.paidAt) return 'already_paid';
  if (['cancelled', 'expired'].includes(order.status)) return 'not_payable';
  if (data.currency !== account.currency) return 'currency_mismatch';
  if (data.amountCents !== totalCents(order)) return 'amount_mismatch';
  return null;
}

// Webhook of Paygate. Any answer other than 200 makes it retry.
async function receivePaygate(accountId, rawBody, headers) {
  const account = await store.get('accounts', accountId);
  if (!account || !signed(account, rawBody, headers['paygate-signature'])) return { status: 401 };
  let event;
  try { event = JSON.parse(rawBody); } catch { return { status: 400 }; }
  if (event?.type !== 'payment.succeeded') return { status: 200 };
  const { orderId } = event.data;
  await withLock(`order:${orderId}`, async () => {
    const order = await store.get('orders', orderId);
    if (await store.get('paymentReviews', event.id) || order?.paygateEvent === event.id) return;
    const reason = problem(account, order, event.data);
    if (reason) return void await store.put('paymentReviews', { id: event.id, accountId, orderId, reason });
    const paid = await markPaid({ id: 'integration:paygate' }, orderId);
    await store.put('orders', { ...paid, paygateEvent: event.id });
  });
  return { status: 200 };
}

module.exports = { receivePaygate };
