# 001 — Reminder messages for overdue customers

- **Status:** Draft
- **Plan:** payment-reminders ([README](README.md))
- **Date:** 2026-01-20
- **Author role:** SYS
- **Branch:** (on In progress)
- **Depends on:** None

## Context

Firms chase overdue customers by hand. They want a ready message per customer.

## Goal

- One message per customer with overdue invoices, limited to the user's own account.
- Only a user with the permission can generate them.

## Areas to investigate

- The overdue rule already lives in `src/report.js`.

## Expected deliverable

- `src/reminders.js` and its tests.

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| Overdue rule shared with the report | 1.5 | 0.2 | 0 | | | | | 1 function moved out of `src/report.js`, 1 test |
| Message per customer | 2.5 | 0.2 | 0.25 | | | | | 1 module, 1 permission, 5 tests. The person reads two messages, 15 minutes |
| **Total** | **4** | **0.4** | **0.25** | — | — | | | |

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| A customer with two overdue invoices gets one message | unit | node --test | tests/reminders.test.js | planned |

## Changes

- (None.)
