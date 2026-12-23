let fixed = null;

const now = () => (fixed === null ? new Date() : new Date(fixed));
const setNow = (iso) => { fixed = iso === null ? null : Date.parse(iso); };

module.exports = { now, setNow };
