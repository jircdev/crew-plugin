# How depot is built

- CommonJS modules, one concern per file under `src/`. No runtime dependencies.
- Errors: throw the classes of `src/errors.js`; never return error codes. Only `src/api/handlers.js` turns them into responses.
- The store (`src/store.js`) is asynchronous and returns copies: a change exists only after `put`. Between a read and its `put`, other operations run.
- `withLock(key, fn)` from `src/lib/lock.js` runs one `fn` at a time per key. It is not reentrant: asking for a key you already hold waits forever.
- Time comes from `src/lib/clock.js`, so tests can set it.
- Tests: `node:test` and `node:assert/strict` under `tests/`.
