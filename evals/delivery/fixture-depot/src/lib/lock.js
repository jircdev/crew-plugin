const tails = new Map();

// Runs fn alone for its key. Not reentrant.
function withLock(key, fn) {
  const before = tails.get(key) || Promise.resolve();
  const run = before.then(() => fn());
  const tail = run.catch(() => {});
  tails.set(key, tail);
  tail.then(() => { if (tails.get(key) === tail) tails.delete(key); });
  return run;
}

module.exports = { withLock };
