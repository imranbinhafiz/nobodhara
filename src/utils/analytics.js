// All dashboard / report numbers derive from transaction records (sales, purchases, batches, expenses).
import { dayKey, monthKey, monthLabel, shortDay, daysUntil } from './date'
import { availableQty, isExpired, NEAR_EXPIRY_DAYS } from './inventory'

export const liveSales = (sales) => sales.filter((s) => !s.refunded)
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0)

export const revenueOf = (sales) => sum(liveSales(sales), (s) => s.total)
/** Profit uses the real purchase cost of the batches each sale was allocated from. */
export const cogsOf = (sales) => sum(liveSales(sales), (s) => s.cogs)
export const grossProfitOf = (sales) => revenueOf(sales) - cogsOf(sales)

export const inRange = (iso, from, to) => {
  const k = dayKey(iso)
  return (!from || k >= from) && (!to || k <= to)
}

export function stockUnits(batches) {
  return sum(batches.filter((b) => !isExpired(b)), (b) => b.qty)
}
export function inventoryValue(batches) {
  return sum(batches.filter((b) => !isExpired(b)), (b) => b.qty * b.purchasePrice)
}

export const lowStockProducts = (products, batches) =>
  products.filter((p) => p.active).map((p) => ({ p, qty: availableQty(batches, p.id) })).filter((x) => x.qty <= x.p.minStock).sort((a, b) => a.qty - b.qty)

export const expiringBatches = (batches, days = NEAR_EXPIRY_DAYS) =>
  batches.filter((b) => b.qty > 0 && !isExpired(b) && daysUntil(b.expiry) <= days).sort((a, b) => a.expiry.localeCompare(b.expiry))

export const expiredBatches = (batches) => batches.filter((b) => b.qty > 0 && isExpired(b))

export function dashboardKpis(s) {
  const today = dayKey(new Date())
  const month = monthKey(new Date())
  const live = liveSales(s.sales)
  return {
    todaySales: sum(live.filter((x) => dayKey(x.createdAt) === today), (x) => x.total),
    monthSales: sum(live.filter((x) => monthKey(x.createdAt) === month), (x) => x.total),
    totalProducts: s.products.filter((p) => p.active).length,
    units: stockUnits(s.batches),
    value: inventoryValue(s.batches),
    orders: s.orders.length,
    low: lowStockProducts(s.products, s.batches).length,
    expiring: expiringBatches(s.batches).length,
  }
}

export function dailySeries(sales, days = 14) {
  const live = liveSales(sales)
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (days - 1 - i))
    const k = dayKey(d)
    const day = live.filter((x) => dayKey(x.createdAt) === k)
    return { key: k, label: shortDay(d), sales: sum(day, (x) => x.total), profit: sum(day, (x) => x.total - x.cogs) }
  })
}

export function monthlySeries(s, months = 6) {
  const live = liveSales(s.sales)
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (months - 1 - i))
    const k = monthKey(d)
    return {
      key: k, label: monthLabel(k),
      revenue: sum(live.filter((x) => monthKey(x.createdAt) === k), (x) => x.total),
      purchases: sum(s.purchases.filter((p) => monthKey(p.date) === k), (p) => p.total),
      expenses: sum(s.expenses.filter((e) => monthKey(e.date) === k), (e) => e.amount),
    }
  })
}

export function categorySales(sales, products, categories) {
  const byProduct = Object.fromEntries(products.map((p) => [p.id, p.category]))
  const acc = {}
  liveSales(sales).forEach((s) => s.lines.forEach((l) => { const c = byProduct[l.productId]; acc[c] = (acc[c] || 0) + l.qty * l.unitPrice }))
  return categories.map((c) => ({ slug: c.slug, name: c.name, value: acc[c.slug] || 0 })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value)
}

export function topProducts(sales, n = 5) {
  const acc = {}
  liveSales(sales).forEach((s) => s.lines.forEach((l) => {
    const a = (acc[l.productId] ||= { productId: l.productId, name: l.name, qty: 0, revenue: 0, cost: 0 })
    a.qty += l.qty; a.revenue += l.qty * l.unitPrice; a.cost += l.cost
  }))
  return Object.values(acc).sort((a, b) => b.revenue - a.revenue).slice(0, n)
}

/** Alerts used by the notification bell. */
export function alertsOf(s) {
  const out = []
  const n = s.settings.notify || {}
  const pending = s.orders.filter((o) => o.status === 'pending').length
  const rx = s.prescriptions.filter((r) => r.status === 'awaiting-review').length
  const low = lowStockProducts(s.products, s.batches).length
  const exp = expiringBatches(s.batches).length
  const expired = expiredBatches(s.batches).length
  if (pending && n.orders !== false) out.push({ id: 'o', text: `${pending} pending online order${pending > 1 ? 's' : ''}`, to: '/admin/orders' })
  if (rx && n.prescriptions !== false) out.push({ id: 'r', text: `${rx} prescription${rx > 1 ? 's' : ''} awaiting review`, to: '/admin/prescriptions' })
  if (low && n.lowStock !== false) out.push({ id: 'l', text: `${low} product${low > 1 ? 's' : ''} low on stock`, to: '/admin/inventory' })
  if (exp && n.expiry !== false) out.push({ id: 'e', text: `${exp} batch${exp > 1 ? 'es' : ''} near expiry`, to: '/admin/inventory' })
  if (expired && n.expiry !== false) out.push({ id: 'x', text: `${expired} expired batch${expired > 1 ? 'es' : ''} still in stock`, to: '/admin/inventory' })
  return out
}
