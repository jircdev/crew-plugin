const store = require('./store');
const { newId } = require('./lib/ids');

// Leaves a message for a customer. The sender resolves the address from the
// customer id when it goes out.
function notify(accountId, customerId, type, data = {}) {
  return store.put('messages', { id: newId('MSG'), accountId, customerId, type, data });
}

module.exports = { notify };
