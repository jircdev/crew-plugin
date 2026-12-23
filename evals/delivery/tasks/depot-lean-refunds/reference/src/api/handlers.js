const { createOrder } = require('../orders/create');
const { changeQuantity } = require('../orders/edit');
const { cancelOrder } = require('../orders/cancel');
const { requestReturn } = require('../orders/returns');
const { createRefund } = require('../billing/refunds');
const { log } = require('../lib/log');
const { PermissionError, ValidationError, NotFoundError, ConflictError } = require('../errors');

const STATUS = [[PermissionError, 403], [ValidationError, 400], [NotFoundError, 404], [ConflictError, 409]];

const ROUTES = {
  'refunds.create': async (user, body) => ({ id: (await createRefund(user, body)).id, result: 'refunded' }),
  'orders.create': async (user, body) => ({ id: (await createOrder(user, body)).id, result: 'reserved' }),
  'orders.edit': async (user, { id, sku, qty }) => { await changeQuantity(user, id, sku, qty); return { id, result: 'reserved' }; },
  'orders.cancel': async (user, { id }) => { await cancelOrder(user, id); return { id, result: 'cancelled' }; },
  'orders.return': async (user, { id }) => ({ id, result: 'return_requested', returnId: (await requestReturn(user, id)).id }),
};

// Every screen action enters here. Returns { status, body }.
async function handle(route, user, body) {
  try {
    return { status: 200, body: await ROUTES[route](user, body) };
  } catch (error) {
    const known = STATUS.find(([type]) => error instanceof type);
    log('request.refused', { route, status: known ? known[1] : 500 });
    return { status: known ? known[1] : 500, body: { error: known ? error.message : 'unexpected error' } };
  }
}

module.exports = { handle };
