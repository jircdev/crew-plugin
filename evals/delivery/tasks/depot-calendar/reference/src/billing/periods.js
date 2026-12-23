const { monthOf } = require('../lib/dates');

const isClosed = (account, iso) => (account.closedPeriods || []).includes(monthOf(iso, account.timezone));

module.exports = { isClosed };
