# Paygate

Paygate collects the payments and tells us with a webhook. One endpoint per depot: the address carries the account id.

## The request

- Header `paygate-signature`: `t=<unix seconds>,v1=<hex>`. The signature is HMAC-SHA256 of `<t>.<raw body>` with the depot's secret. While a secret is being replaced Paygate sends one `v1` per secret, and one valid `v1` is enough. The depot's side may also hold several secrets at that time (`paygateSecrets` on the account).
- A request whose `t` is more than 300 seconds away from now, in either direction, is refused.
- Body: `{ "id": "evt_…", "type": "payment.succeeded", "data": { "orderId", "amountCents", "currency", "card": { "last4" }, "email" } }`.

## What we answer

| Situation | Status |
|---|---|
| Signature missing, malformed, invalid or out of time; unknown depot | 401 |
| Valid signature, body that is not JSON | 400 |
| Anything else we understood, including event types we do not use | 200 |

Any answer other than 200 makes Paygate retry for three days, so a problem on our side of the business (an order that does not exist, an amount that does not match) is a 200 that leaves a row in `paymentReviews`: `id` (the event id), `accountId`, `orderId`, `reason` (`unknown_order`, `amount_mismatch`, `currency_mismatch`, `already_paid`, `not_payable`).

## What to expect

- Paygate delivers at least once: the same event id can arrive several times, even at the same moment. It counts once.
- Two different events can pay the same order (the customer paid twice). The first pays; the second is `already_paid`.
- An order that is cancelled or expired is `not_payable`.
- An order of another depot is an `unknown_order`.
- The account's `currency` is the only one accepted.
