# Stock

Each product keeps `onHand` (units in the depot) and `reserved` (units promised to orders). `reserved` never exceeds `onHand` and never goes below zero.

- Every change to a product happens while holding the lock `stock:<accountId>:<sku>`.
- An operation that touches several products takes their locks in alphabetical order of sku, so two operations never wait for each other.
- An order's reservation is released exactly once, whoever releases it: the customer who cancels or the job that expires unpaid orders. A change of an order's status happens while holding `order:<id>`, taken before any stock lock.
- Unpaid orders expire 48 hours after they were created.
