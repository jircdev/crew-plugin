const lines = [];

const log = (event, fields = {}) => { lines.push({ event, ...fields }); };
const logged = () => lines;
const clearLog = () => { lines.length = 0; };

module.exports = { log, logged, clearLog };
