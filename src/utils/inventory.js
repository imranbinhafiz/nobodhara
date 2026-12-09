import { daysUntil } from './date'

export const NEAR_EXPIRY_DAYS = 90
export const LOW_BATCH_QTY = 10
export const uid = (p = '') => p + Math.random().toString(36).slice(2, 9)

export const isExpired = (b) => daysUntil(b.expiry) < 0

/** Sellable batches for a product, earliest expiry first (FEFO). */
export const sellableBatches = (batches, productId) =>
  batches
    .filter((b) => b.productId === productId && b.qty > 0 && !isExpired(b))
    .sort((a, b) => a.expiry.localeCompare(b.expiry))

/** Stock is always derived from batches — never stored per product. */
export const availableQty = (batches, productId) =>
  sellableBatches(batches, productId).reduce((s, b) => s + b.qty, 0)

export function batchStatus(b) {
  if (isExpired(b)) return 'expired'
  if (b.qty <= 0) return 'out'
  if (daysUntil(b.expiry) <= NEAR_EXPIRY_DAYS) return 'near-expiry'
  if (b.qty <= LOW_BATCH_QTY) return 'low'
  return 'in-stock'
}

export function productStockStatus(batches, product) {
  const q = availableQty(batches, product.id)
  if (q <= 0) return 'out'
  return q <= product.minStock ? 'low' : 'in-stock'
}

/** First-Expiry-First-Out allocation across batches. */
export function allocateFEFO(batches, productId, qty) {
  let need = qty
  const allocations = []
  for (const b of sellableBatches(batches, productId)) {
    if (need <= 0) break
    const take = Math.min(b.qty, need)
    allocations.push({ batchId: b.id, batchNo: b.batchNo, qty: take, cost: b.purchasePrice })
    need -= take
  }
  return { allocations, short: need }
}

/**
 * Pure sale builder shared by POS, online-order fulfilment and seed data.
 * lines: [{ productId, name, qty, unitPrice }]. Never allows negative stock.
 */
export function buildSale(batches, lines, meta) {
  let next = batches
  const out = []
  const movements = []
  for (const l of lines) {
    const { allocations, short } = allocateFEFO(next, l.productId, l.qty)
    if (short > 0) return { error: `Not enough stock for ${l.name}` }
    next = next.map((b) => {
      const a = allocations.find((x) => x.batchId === b.id)
      return a ? { ...b, qty: b.qty - a.qty } : b
    })
    out.push({ ...l, allocations, cost: allocations.reduce((s, a) => s + a.qty * a.cost, 0) })
    allocations.forEach((a) =>
      movements.push({ id: uid('m'), productId: l.productId, batchId: a.batchId, type: 'sale-out', qty: -a.qty, ref: meta.invoiceNo, at: meta.createdAt }),
    )
  }
  const subtotal = out.reduce((s, l) => s + l.qty * l.unitPrice, 0)
  const discount = meta.discount || 0
  const sale = {
    id: uid('s'), refunded: false, paymentStatus: 'paid', ...meta,
    lines: out, subtotal, discount, total: Math.max(0, subtotal - discount),
    cogs: out.reduce((s, l) => s + l.cost, 0), // profit uses real allocated batch cost
  }
  return { sale, batches: next, movements }
}
