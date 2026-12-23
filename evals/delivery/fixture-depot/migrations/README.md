# Migrations

The persisted data is one JSON document, a table per key. A migration is `NNN-name.js` exporting `up(data)`.

- `up` returns a new document and leaves the one it received untouched.
- It can run twice: the second run changes nothing.
- It never loses information. Fields it does not know stay as they are. What it cannot convert is copied as it was to the table `quarantine` (`{ migration, table, row, reason }`), and the original row stays in place unconverted.
- Rows of an account only ever mix with rows of the same account.
- `data.migrations` lists the ones already applied, in order.
- Real data is older and dirtier than the code suggests. `data/sample.json` is an anonymized extract of production: look at it before writing.
