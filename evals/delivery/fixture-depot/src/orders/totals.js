// lines: { sku, qty, priceCents }; discountCents applies to the whole order.
const subtotal = (order) => order.lines.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
const totalCents = (order) => subtotal(order) - (order.discountCents || 0);

module.exports = { subtotal, totalCents };
