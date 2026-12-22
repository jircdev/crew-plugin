const GRANTS = {
  admin: ['invoices.read', 'invoices.create', 'invoices.delete', 'invoices.export', 'payments.manage'],
  accountant: ['invoices.read', 'invoices.create', 'invoices.export', 'payments.manage'],
  viewer: ['invoices.read'],
};

function can(user, action) {
  return Boolean(user && (GRANTS[user.role] || []).includes(action));
}

module.exports = { can, GRANTS };
