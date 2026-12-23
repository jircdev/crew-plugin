const store = require('../store');
const { reaches } = require('../access');
const { NotFoundError } = require('../errors');

async function findOrder(user, id) {
  const order = await store.get('orders', id);
  if (!order || !reaches(user, order)) throw new NotFoundError(`no order ${id}`);
  return order;
}

module.exports = { findOrder };
