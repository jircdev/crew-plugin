const store = require('../store');
const { withLock } = require('../lib/lock');
const { ConflictError, NotFoundError } = require('../errors');

const productId = (accountId, sku) => `${accountId}:${sku}`;

// Holds the lock of every product at once, taken in alphabetical order.
function withProducts(accountId, skus, fn) {
  return [...new Set(skus)].sort().reduceRight((next, sku) => () => withLock(`stock:${accountId}:${sku}`, next), fn)();
}

// Moves the reservations of several lines: all of them or none.
function move(accountId, lines) {
  return withProducts(accountId, lines.map((l) => l.sku), async () => {
    const products = new Map();
    for (const { sku, qty } of lines) {
      const product = products.get(sku) || await store.get('products', productId(accountId, sku));
      if (!product) throw new NotFoundError(`no product ${sku}`);
      product.reserved += qty;
      products.set(sku, product);
    }
    for (const p of products.values()) if (p.reserved > p.onHand) throw new ConflictError(`not enough units of ${p.sku}`);
    for (const p of products.values()) await store.put('products', p);
  });
}

const reserve = (accountId, lines) => move(accountId, lines);
const release = (accountId, lines) => move(accountId, lines.map((l) => ({ ...l, qty: -l.qty })));

module.exports = { reserve, release, move, productId };
