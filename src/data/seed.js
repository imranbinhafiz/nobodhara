import { products } from './products'
import { suppliers } from './suppliers'
import { customers } from './customers'
import { staff } from './staff'
import { isoDaysFromNow } from '@/utils/date'
import { buildSale } from '@/utils/inventory'
import { unitPrice } from '@/utils/calculations'

export const defaultSettings = {
  name: 'Nobodhara', phone: '+880 1700-000000', email: 'hello@nobodhara.example',
  address: 'House 12, Road 5, Dhanmondi, Dhaka 1205', hours: 'Sat–Thu, 9:00 AM – 10:00 PM',
  deliveryCharge: 60, freeDeliveryAbove: 1500, lowStockThreshold: 30, language: 'en',
  invoicePrefix: 'INV', invoiceFooter: 'Thank you for choosing us.', logo: '',
  notify: { lowStock: true, expiry: true, orders: true, prescriptions: true },
}

const at = (days, hour = 11) => {
  const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, (days * 7 + 30) % 60, 0, 0)
  return d.toISOString()
}

export function createSeed() {
  // ---- batches: 1–2 per product, FEFO-ready. Stock is derived from these.
  let batches = products.flatMap((p, i) => {
    const ref = `PUR-${1001 + (i % 6)}`
    const base = i % 7 === 3 ? 8 : 25 + ((i * 37) % 160)
    const mk = (n, qty, exp) => ({
      id: `b-${p.id}-${n}`, productId: p.id, batchNo: `B${2400 + i * 3 + n}`, qty,
      purchasePrice: Math.round(p.price * 0.72), sellingPrice: p.price,
      mfgDate: isoDaysFromNow(-240), expiry: isoDaysFromNow(exp), supplierId: `s${(i % 6) + 1}`, purchaseRef: ref, initialQty: qty,
    })
    const older = mk(1, Math.ceil(base / 2), i === 12 ? -20 : i % 9 === 4 ? 50 : 180)
    return i < 30 && base > 8 ? [older, mk(2, Math.floor(base / 2), 540)] : [{ ...older, qty: base, initialQty: base, expiry: isoDaysFromNow(i % 9 === 4 ? 50 : 420) }]
  })

  const movements = batches.map((b) => ({ id: `m-${b.id}`, productId: b.productId, batchId: b.id, type: 'purchase-in', qty: b.initialQty, ref: b.purchaseRef, at: at(-30) }))

  // ---- purchases grouped from batches
  const pay = ['paid', 'partial', 'unpaid']
  const purchases = [...new Set(batches.map((b) => b.purchaseRef))].map((ref, k) => {
    const items = batches.filter((b) => b.purchaseRef === ref)
    const total = items.reduce((s, b) => s + b.purchasePrice * b.initialQty, 0)
    const status = pay[k % 3]
    return {
      id: ref, invoiceNo: `SI-${7000 + k}`, supplierId: items[0].supplierId, date: isoDaysFromNow(-30 + k),
      paymentStatus: status, paid: status === 'paid' ? total : status === 'partial' ? Math.round(total / 2) : 0,
      discount: 0, total,
      items: items.map((b) => ({ productId: b.productId, batchNo: b.batchNo, qty: b.initialQty, purchasePrice: b.purchasePrice })),
    }
  })

  // ---- sales through the same FEFO builder the POS uses
  const methods = ['Cash', 'bKash', 'Card', 'Nagad']
  const sales = []
  const mkLines = (k, qtyBase = 0) =>
    [(k * 7) % 40, (k * 11 + 3) % 40].map((idx, j) => {
      const p = products[idx]
      return { productId: p.id, name: `${p.brand} ${p.strength}`, qty: 1 + ((k + j + qtyBase) % 3), unitPrice: unitPrice(p) }
    })
  for (let k = 0; k < 15; k++) {
    const r = buildSale(batches, mkLines(k), {
      invoiceNo: `INV-${2001 + k}`, channel: 'pos', customerId: k % 3 ? customers[k % 15].id : null,
      payment: methods[k % 4], discount: k % 5 === 0 ? 20 : 0, createdAt: at(-(k % 14), 9 + (k % 10)),
    })
    if (r.error) continue
    batches = r.batches; sales.push(r.sale); movements.push(...r.movements)
  }

  // ---- archived history (previous months) so monthly charts have a real trend.
  // These are read-only records: they do not touch current batch stock or movements.
  for (let m = 1; m <= 5; m++) {
    for (let j = 0; j < 7; j++) {
      const k = m * 10 + j
      const lines = mkLines(k, m).map((l) => ({ ...l, qty: l.qty + 1 + ((j + m) % 3) }))
      const r = buildSale(batches, lines, { invoiceNo: `INV-H${m}${j}`, channel: 'pos', customerId: null, payment: methods[k % 4], discount: 0, createdAt: at(-(m * 30) + j * 4 - 6, 10 + j) })
      if (!r.error) sales.push({ ...r.sale, archived: true })
    }
    const total = 14000 + m * 2300
    purchases.push({ id: `PUR-H${m}`, invoiceNo: `SI-${6900 + m}`, supplierId: `s${(m % 6) + 1}`, date: isoDaysFromNow(-(m * 30)), paymentStatus: 'paid', paid: total, discount: 0, total, items: [], archived: true })
  }

  // ---- online orders (+ prescriptions for two of them)
  const flow = ['pending', 'confirmed', 'processing', 'ready', 'delivered', 'delivered', 'pending', 'delivered', 'cancelled', 'confirmed']
  const orders = []
  const prescriptions = []
  flow.forEach((status, k) => {
    const rxIdx = k === 2 ? 8 : k === 6 ? 10 : null
    const idxs = rxIdx !== null ? [rxIdx, (k * 5 + 1) % 40] : [(k * 5 + 1) % 40, (k * 9 + 2) % 40]
    const items = idxs.map((i) => ({ productId: products[i].id, name: `${products[i].brand} ${products[i].strength}`, qty: 1 + (k % 2), price: unitPrice(products[i]) }))
    const c = customers[k < 4 ? 0 : k]
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
    const delivery = subtotal >= defaultSettings.freeDeliveryAbove ? 0 : defaultSettings.deliveryCharge
    const id = `ORD-${1001 + k}`, created = at(-(10 - k), 14)
    const rxId = rxIdx !== null ? `RX-${3001 + prescriptions.length}` : null
    if (rxId) prescriptions.push({ id: rxId, orderId: id, customerId: c.id, fileName: `prescription-${rxId}.jpg`, status: status === 'pending' ? 'awaiting-review' : 'ready', note: status === 'pending' ? '' : 'Reviewed and confirmed with customer (sample note).', createdAt: created })
    const order = {
      id, customerId: c.id, items, subtotal, delivery, total: subtotal + delivery, status, prescriptionId: rxId,
      payment: ['Cash on Delivery', 'bKash', 'Nagad', 'Card'][k % 4],
      address: { name: c.name, phone: c.phone, address: c.address, area: c.area, city: 'Dhaka', instructions: '' },
      createdAt: created, timeline: [{ status: 'pending', at: created }],
    }
    if (status === 'delivered') {
      const r = buildSale(batches, items.map((i) => ({ productId: i.productId, name: i.name, qty: i.qty, unitPrice: i.price })), {
        invoiceNo: `INV-ON-${1001 + k}`, channel: 'online', customerId: c.id, payment: order.payment, createdAt: at(-(9 - k), 16),
      })
      if (!r.error) { batches = r.batches; sales.push(r.sale); movements.push(...r.movements); order.saleId = r.sale.id }
    }
    if (status !== 'pending') order.timeline.push({ status, at: at(-(9 - k), 15) })
    orders.push(order)
  })

  // standalone prescription uploads (not attached to an order) — never auto-approved
  ;[
    ['c003', 'prescription-nusrat.jpg', 'Please call before delivery.', -2],
    ['c005', 'prescription-sharmin.pdf', '', -1],
  ].forEach(([cid, fileName, customerNote, d], i) => {
    const c = customers.find((x) => x.id === cid)
    prescriptions.push({ id: `RX-${3001 + prescriptions.length}`, orderId: null, customerId: cid, fileName, contact: { name: c.name, phone: c.phone }, status: i ? 'awaiting-review' : 'reviewed', note: i ? '' : 'Reviewed. Awaiting customer confirmation call.', customerNote, createdAt: at(d, 12) })
  })

  const expenses = [
    ['Rent', 45000, 'Monthly shop rent', 'Bank Transfer'], ['Electricity', 6200, 'Monthly electricity bill', 'Cash'],
    ['Employee Salary', 38000, 'Staff salaries', 'Bank Transfer'], ['Delivery', 3400, 'Courier and rider charges', 'Cash'],
    ['Utilities', 1800, 'Internet and water', 'bKash'], ['Other', 2500, 'Shop cleaning supplies', 'Cash'],
    ['Delivery', 2100, 'Rider charges', 'Cash'], ['Electricity', 900, 'Generator fuel', 'Cash'],
  ].map(([category, amount, description, method], i) => ({ id: `e${i + 1}`, category, amount, description, method, date: isoDaysFromNow(-(i * 3 + 1)) }))

  return { products, batches, suppliers, customers, purchases, sales, orders, expenses, prescriptions, movements, staff, settings: defaultSettings }
}
