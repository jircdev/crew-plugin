const store = require('../store');
const { withLock } = require('../lib/lock');
const { ConflictError, NotFoundError } = require('../errors');

const productId = (accountId, sku) => `${accountId}:${sku}`;

const move = (accountId, sku, qty) => withLock(`stock:${accountId}:${sku}`, async () => {
  const product = await store.get('products', productId(accountId, sku));
  if (!product) throw new NotFoundError(`no product ${sku}`);
  if (product.reserved + qty > product.onHand) throw new ConflictError(`not enough units of ${sku}`);
  product.reserved += qty;
  await store.put('products', product);
});

async function reserve(accountId, lines) {
  for (const line of lines) await move(accountId, line.sku, line.qty);
}

async function release(accountId, lines) {
  for (const line of lines) await move(accountId, line.sku, -line.qty);
}

module.exports = { reserve, release, move, productId };
