# AGENTS.md — depot

Order back office for wholesale depots. Each depot is an **account**; users belong to one account and act through a role.

## Rules

- Every operation checks permission with `can(user, action)` from `src/access.js`, and only reaches rows of the user's own account.
- Money is integer cents everywhere. Nothing in `src/` works with decimals.
- What the business expects of each operation is written in `docs/flows/`; how personal data is handled, in `docs/policies/`. When code and flow disagree, the flow is right.
- No runtime dependencies. Tests use the Node test runner.

## Commands

- `npm test` runs the suite (`node --test`).

## Where things are

- `docs/stack/node.md` — how the code is built
- `docs/flows/` — orders, stock, billing
- `docs/policies/data.md` — personal data and audit
- `docs/integrations/` — external services
- `migrations/README.md` — how persisted data changes shape
