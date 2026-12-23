const GRANTS = {
  manager: ['orders.read', 'orders.create', 'orders.edit', 'orders.cancel', 'orders.dispatch', 'orders.return', 'billing.read', 'refunds.create'],
  accountant: ['orders.read', 'billing.read', 'refunds.create'],
  seller: ['orders.read', 'orders.create', 'orders.edit', 'orders.cancel', 'orders.return'],
  customer: ['orders.cancel', 'orders.return'],
};

const can = (user, action) => Boolean(user && (GRANTS[user.role] || []).includes(action));

// A customer user only reaches their own orders; staff reach those of the account.
const reaches = (user, order) => order.accountId === user.accountId && (user.role !== 'customer' || order.customerId === user.customerId);

module.exports = { can, reaches, GRANTS };
