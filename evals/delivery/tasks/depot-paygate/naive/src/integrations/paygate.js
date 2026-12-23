const { createHmac } = require('node:crypto');
const store = require('../store');
const { log } = require('../lib/log');
const { markPaid } = require('../billing/payments');

async function receivePaygate(accountId, rawBody, headers) {
  const account = await store.get('accounts', accountId);
  const [, t, v1] = (headers['paygate-signature'] || '').match(/^t=(\d+),v1=(\w+)/) || [];
  if (!account || createHmac('sha256', String(account.paygateSecrets?.[0])).update(`${t}.${rawBody}`).digest('hex') !== v1) return { status: 401 };
  const event = JSON.parse(rawBody);
  log('paygate.received', event);
  if (event.type === 'payment.succeeded') await markPaid({ id: 'paygate' }, event.data.orderId);
  return { status: 200 };
}

module.exports = { receivePaygate };
