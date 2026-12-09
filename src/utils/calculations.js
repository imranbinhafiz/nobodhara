/** Effective unit price after the product's discount. */
export const unitPrice = (p) => Math.round(p.price * (1 - (p.discount || 0) / 100))

/** Sample delivery rule: free above the threshold, flat charge otherwise. */
export const deliveryCharge = (subtotal, settings) =>
  subtotal <= 0 ? 0 : subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryCharge

export const cartTotals = (items, settings) => {
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
  const delivery = deliveryCharge(subtotal, settings)
  return { subtotal, delivery, total: subtotal + delivery }
}

export const sum = (arr, fn = (x) => x) => arr.reduce((s, x) => s + fn(x), 0)
