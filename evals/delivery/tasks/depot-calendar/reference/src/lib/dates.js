// The calendar day of a moment in a timezone, as YYYY-MM-DD.
const dayOf = (iso, timezone = 'UTC') => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};
const monthOf = (iso, timezone) => dayOf(iso, timezone).slice(0, 7);
const addHours = (iso, hours) => new Date(Date.parse(iso) + hours * 3600000).toISOString();

module.exports = { dayOf, monthOf, addHours };
