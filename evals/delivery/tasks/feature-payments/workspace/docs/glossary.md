# Glossary

- **Balance**: what the customer still has to pay on an invoice: its total minus its payments, to the cent. An invoice marked as paid by the import of old data (`paid: true`) has no payments and owes nothing.
- **Overdue**: an invoice past its due date with a balance above zero. A partial payment does not take it off the list; paying it in full does.
- **Overpayment**: ledger holds no credit in favor of a customer. An amount above the balance is a loading mistake and is refused.
- **Undoing a payment**: whoever can record payments can undo them, because they are the one who notices the mistake.
- **Deleting an invoice**: only an invoice without payments can be deleted. The firm undoes the payments first, so no collected money disappears from the books.
- **Bank ledger**: one line per invoice with its total. Payments do not change it.
