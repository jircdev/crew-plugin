const store = require('./store');
const { now } = require('./lib/clock');
const { newId } = require('./lib/ids');

// Who did what on which row. `actor` is a user, or the name of a job.
function record(actor, accountId, action, entityId, details = {}) {
  const by = typeof actor === 'string' ? actor : actor.id;
  return store.put('audit', { id: newId('AUD'), accountId, by, action, entityId, details, at: now().toISOString() });
}

module.exports = { record };
