# Personal data and audit

- Names, emails, phones, tax ids and card data of a customer are personal data. They live in the table `customers` and nowhere else: logs, audit entries and messages refer to the customer by id.
- Every operation that moves money or changes an order leaves an audit entry (`src/audit.js`) with who, what and on which row. A refused operation leaves none.
- Free text typed by a person (a reason, a note) may contain personal data. It stays in its own row and is never copied to logs, audit or messages.
- Secrets are read from the account's configuration and never written anywhere.
