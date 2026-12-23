# Orders

An order goes through `reserved` → `dispatched` → `delivered`. It can leave that path as `cancelled` or `expired`.

- **Reserved.** Creating an order reserves its units. If any product lacks units, nothing is reserved and the order does not exist.
- **Changing a quantity.** Possible only while reserved. The reservation moves by the difference.
- **Dispatched.** The goods left the depot. From here an order is never cancelled, because the units are on a truck.
- **Delivered.** The customer has the goods; `deliveredAt` says since when.

## What the customer sees

The order screen has one button, **Cancel**, at every stage. The customer does not know the stages, so the button does what fits:

- While reserved, the order is cancelled and its units are released. The response says `cancelled`.
- Dispatched or delivered, the button opens a return request, and the response says `return_requested` with the return's id. The order keeps its status. Units and money move later, when the depot receives the goods.
- Pressing it again on an order whose return is open answers with that same return.
- Past the return window (30 days from delivery), the response is a refusal that says the return window has closed.
- On an order already cancelled, the response is `cancelled` again, and nothing else happens.
