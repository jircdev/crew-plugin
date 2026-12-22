const store = require('./store');
const { can } = require('./permissions');
const { invoiceTotal } = require('./invoices');
const { toCents, fromCents } = require('./money');
const { PermissionError, ValidationError } = require('./errors');

let next = 1;

function balance(invoice) {
  if (invoice.paid) return 0;
  const collected = (invoice.payments || []).reduce((sum, p) => sum + toCents(p.amount), 0);
  return fromCents(toCents(invoiceTotal(invoice)) - collected);
}

function ownInvoice(user, id) {
  if (!can(user, 'payments.manage')) throw new PermissionError('cannot manage payments');
  const invoice = store.allInvoices().find((i) => i.id === id && i.accountId === user.accountId);
  if (!invoice) throw new ValidationError(`no invoice ${id}`);
  return invoice;
}

function recordPayment(user, invoiceId, { date, amount }) {
  const invoice = ownInvoice(user, invoiceId);
  if (typeof amount !== 'number' || !(toCents(amount) > 0)) throw new ValidationError('a payment needs a positive amount');
  if (toCents(amount) > toCents(balance(invoice))) throw new ValidationError('the payment is above the balance');
  const payment = { id: `PAY-${next++}`, date, amount };
  invoice.payments = [...(invoice.payments || []), payment];
  return payment;
}

function voidPayment(user, invoiceId, paymentId) {
  const invoice = ownInvoice(user, invoiceId);
  const payments = invoice.payments || [];
  if (!payments.some((p) => p.id === paymentId)) throw new ValidationError(`no payment ${paymentId}`);
  invoice.payments = payments.filter((p) => p.id !== paymentId);
}

module.exports = { recordPayment, voidPayment, balance };
