let next = 1;
const newId = (prefix) => `${prefix}-${next++}`;

module.exports = { newId };
