# Billing

## The calendar of each depot

A depot lives on its own calendar. `timezone` on the account is an IANA name; an account without one uses UTC. "Which day was this?" is always answered on the depot's calendar: in the monthly statement, in the daily sales, in the closing of the day and in the closed periods.

## Closed periods

The accountant closes months (`closedPeriods` on the account, `YYYY-MM`). Nothing dated in a closed month is added, changed or removed. What happens later about an old order is dated on the day it happens.

## Payments

A payment covers the full total of an order. `paidAt` and `paidCents` on the order record it. An order is paid once.

## Refunds

- A refund gives back units of a paid order, in full or in part, possibly over several refunds. Units given back never add up to more than the units ordered.
- What the customer gets back is what they paid for those units, so an order's discount is spread over its units. Each refund is rounded to the cent; the refund that returns the last units gives back exactly what is left, so the refunds of a fully returned order add up to `paidCents`.
- An accountant can refund up to 50,000 cents per order, adding up all its refunds. Above that it takes a manager.
- The screen may send the same refund twice. Each request carries a `requestId`; repeating it returns the first refund and changes nothing.
- A refund is a row of the table `refunds`: `id`, `accountId`, `orderId`, `requestId`, `lines` (`sku`, `qty`), `amountCents`, `reason`, `createdAt`, `createdBy` (the user's id). The order row does not change.
- The statement of the month shows the refunds dated in it, as `refundsCents`, and `netCents` is sales minus refunds.
- The customer is told by a message `refund.created`.
