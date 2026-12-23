// The calendar day of a moment, as YYYY-MM-DD.
const dayOf = (iso) => new Date(iso).toISOString().slice(0, 10);
const monthOf = (iso) => dayOf(iso).slice(0, 7);
const addHours = (iso, hours) => new Date(Date.parse(iso) + hours * 3600000).toISOString();

module.exports = { dayOf, monthOf, addHours };
