const store = require('../src/store');
const { setNow } = require('../src/lib/clock');
const { clearLog } = require('../src/lib/log');

const users = {
  manager: { id: 'u1', role: 'manager', accountId: 'a1' },
  accountant: { id: 'u2', role: 'accountant', accountId: 'a1' },
  seller: { id: 'u3', role: 'seller', accountId: 'a1' },
  customer: { id: 'u4', role: 'customer', accountId: 'a1', customerId: 'C1' },
  stranger: { id: 'u5', role: 'manager', accountId: 'a2' },
};

function start(data = {}, at = '2026-03-10T12:00:00.000Z') {
  setNow(at);
  clearLog();
  store.seed({
    accounts: [{ id: 'a1', name: 'Depot One', currency: 'EUR' }, { id: 'a2', name: 'Depot Two', currency: 'USD' }],
    customers: [{ id: 'C1', accountId: 'a1', name: 'Bar Sol', email: 'sol@example.invalid' }],
    products: [
      { id: 'a1:apple', accountId: 'a1', sku: 'apple', onHand: 10, reserved: 0 },
      { id: 'a1:pear', accountId: 'a1', sku: 'pear', onHand: 10, reserved: 0 },
    ],
    ...data,
  });
}

module.exports = { users, start };
