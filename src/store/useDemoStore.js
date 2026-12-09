import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createSeed } from '@/data/seed'
import { buildSale, availableQty, uid } from '@/utils/inventory'
import { unitPrice, cartTotals } from '@/utils/calculations'

const now = () => new Date().toISOString()
const rxNext = {
  'awaiting-review': ['reviewed', 'clarification'],
  clarification: ['awaiting-review'],
  reviewed: ['confirmation-required'],
  'confirmation-required': ['ready'],
  ready: [],
}
const needsRx = ['confirmed', 'processing', 'ready', 'delivered']

export const useDemoStore = create(
  persist(
    (set, get) => ({
      ...createSeed(),
      cart: [], // [{ productId, qty }]
      wishlist: [],
      session: { customerId: 'c001', demo: true, loggedIn: false },
      addresses: [
        { id: 'a1', label: 'Home', address: 'House 12, Road 5', area: 'Dhanmondi', city: 'Dhaka' },
        { id: 'a2', label: 'Office', address: 'Level 4, Road 11, Block D', area: 'Banani', city: 'Dhaka' },
      ],

      // ---------- demo session (no real authentication) ----------
      login: () => set((s) => ({ session: { ...s.session, customerId: 'c001', loggedIn: true } })),
      logout: () => set((s) => ({ session: { ...s.session, customerId: 'c001', loggedIn: false } })),
      register: ({ name, phone, email }) => {
        const id = uid('c')
        set((s) => ({
          customers: [...s.customers, { id, name, phone, email: email || '', area: '', address: '', city: 'Dhaka' }],
          session: { ...s.session, customerId: id, loggedIn: true },
          addresses: [],
        }))
        return id
      },
      saveProfile: (patch) => set((s) => ({ customers: s.customers.map((c) => (c.id === s.session.customerId ? { ...c, ...patch } : c)) })),
      saveAddress: (a) => set((s) => ({ addresses: s.addresses.some((x) => x.id === a.id) ? s.addresses.map((x) => (x.id === a.id ? { ...x, ...a } : x)) : [...s.addresses, { ...a, id: uid('a') }] })),
      deleteAddress: (id) => set((s) => ({ addresses: s.addresses.filter((x) => x.id !== id) })),
      saveCustomer: (c) => set((s) => ({ customers: s.customers.some((x) => x.id === c.id) ? s.customers.map((x) => (x.id === c.id ? { ...x, ...c } : x)) : [...s.customers, { city: 'Dhaka', ...c, id: uid('c') }] })),

      // ---------- cart & wishlist ----------
      addToCart: (productId, qty = 1) => set((s) => {
        const max = availableQty(s.batches, productId)
        const cur = s.cart.find((i) => i.productId === productId)
        const next = Math.min(max, (cur?.qty || 0) + qty)
        if (next <= 0) return s
        return { cart: cur ? s.cart.map((i) => (i.productId === productId ? { ...i, qty: next } : i)) : [...s.cart, { productId, qty: next }] }
      }),
      setCartQty: (productId, qty) => set((s) => ({
        cart: qty <= 0 ? s.cart.filter((i) => i.productId !== productId)
          : s.cart.map((i) => (i.productId === productId ? { ...i, qty: Math.min(qty, availableQty(s.batches, productId)) } : i)),
      })),
      removeFromCart: (productId) => set((s) => ({ cart: s.cart.filter((i) => i.productId !== productId) })),
      clearCart: () => set({ cart: [] }),
      toggleWishlist: (id) => set((s) => ({ wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id] })),

      // ---------- online orders ----------
      placeOrder: (form) => {
        const s = get()
        const items = s.cart.map((c) => {
          const p = s.products.find((x) => x.id === c.productId)
          return { productId: p.id, name: `${p.brand} ${p.strength}`, qty: c.qty, price: unitPrice(p) }
        })
        const hasRx = s.cart.some((c) => s.products.find((p) => p.id === c.productId)?.rx)
        if (!items.length || (hasRx && !form.rxFileName)) return { error: 'A prescription file is required for prescription items.' }
        const t = cartTotals(items, s.settings)
        const id = `ORD-${1001 + s.orders.length}`
        const rxId = hasRx ? `RX-${3001 + s.prescriptions.length}` : null
        const order = {
          id, customerId: s.session.customerId, items, ...t, status: 'pending', prescriptionId: rxId, payment: form.payment,
          address: { name: form.name, phone: form.phone, address: form.address, area: form.area, city: form.city, instructions: form.instructions || '' },
          createdAt: now(), timeline: [{ status: 'pending', at: now() }],
        }
        set({
          orders: [order, ...s.orders], cart: [],
          prescriptions: rxId ? [{ id: rxId, orderId: id, customerId: s.session.customerId, fileName: form.rxFileName, status: 'awaiting-review', note: '', createdAt: now() }, ...s.prescriptions] : s.prescriptions,
        })
        return { order }
      },
      updateOrderStatus: (id, status) => {
        const s = get()
        const o = s.orders.find((x) => x.id === id)
        const rx = s.prescriptions.find((x) => x.id === o?.prescriptionId)
        if (!o) return { error: 'Order not found' }
        if (rx && rx.status !== 'ready' && needsRx.includes(status)) return { error: 'Prescription must be reviewed and marked ready first.' }
        let patch = { status, timeline: [...o.timeline, { status, at: now() }] }
        let extra = {}
        if (status === 'delivered' && !o.saleId) { // deduct stock via FEFO and record revenue
          const r = buildSale(s.batches, o.items.map((i) => ({ productId: i.productId, name: i.name, qty: i.qty, unitPrice: i.price })), {
            invoiceNo: `INV-ON-${o.id.slice(4)}`, channel: 'online', customerId: o.customerId, payment: o.payment, createdAt: now(),
          })
          if (r.error) return { error: r.error }
          patch.saleId = r.sale.id
          extra = { batches: r.batches, sales: [r.sale, ...s.sales], movements: [...r.movements, ...s.movements] }
        }
        set({ ...extra, orders: s.orders.map((x) => (x.id === id ? { ...x, ...patch } : x)) })
        return { ok: true }
      },

      // ---------- prescriptions (explicit transitions only, never auto-approved) ----------
      updatePrescription: (id, status, note) => {
        const rx = get().prescriptions.find((x) => x.id === id)
        if (!rx || !rxNext[rx.status].includes(status)) return { error: 'That status change is not allowed.' }
        set((s) => ({ prescriptions: s.prescriptions.map((x) => (x.id === id ? { ...x, status, note: note ?? x.note } : x)) }))
        return { ok: true }
      },

      // standalone prescription upload (no cart) — always starts as awaiting pharmacist review
      submitPrescription: ({ fileName, name, phone, notes }) => {
        const s = get()
        const rx = { id: `RX-${3001 + s.prescriptions.length}`, orderId: null, customerId: s.session.customerId, fileName, contact: { name, phone }, status: 'awaiting-review', note: '', customerNote: notes || '', createdAt: now() }
        set({ prescriptions: [rx, ...s.prescriptions] })
        return rx
      },

      // ---------- purchases ----------
      addPurchase: (p) => set((s) => {
        const id = `PUR-${1001 + s.purchases.length}`
        const batches = p.items.map((i, n) => ({
          id: uid('b'), productId: i.productId, batchNo: i.batchNo, qty: i.qty, initialQty: i.qty, purchasePrice: i.purchasePrice,
          sellingPrice: i.sellingPrice, mfgDate: i.mfgDate || '', expiry: i.expiry, supplierId: p.supplierId, purchaseRef: id,
        }))
        const gross = p.items.reduce((t, i) => t + i.qty * i.purchasePrice, 0)
        const total = Math.max(0, gross - (p.discount || 0))
        const paid = p.paymentStatus === 'paid' ? total : p.paymentStatus === 'partial' ? Math.round(total / 2) : 0
        return {
          batches: [...s.batches, ...batches],
          movements: [...batches.map((b) => ({ id: uid('m'), productId: b.productId, batchId: b.id, type: 'purchase-in', qty: b.qty, ref: p.invoiceNo, at: now() })), ...s.movements],
          purchases: [{ id, invoiceNo: p.invoiceNo, supplierId: p.supplierId, date: p.date, paymentStatus: p.paymentStatus, paid, discount: p.discount || 0, total,
            items: p.items.map((i) => ({ productId: i.productId, batchNo: i.batchNo, qty: i.qty, purchasePrice: i.purchasePrice })) }, ...s.purchases],
        }
      }),

      // ---------- POS & sales ----------
      completePosSale: ({ lines, customerId, discount, payment, paymentStatus = 'paid' }) => {
        const s = get()
        const r = buildSale(s.batches, lines, { invoiceNo: `${s.settings.invoicePrefix || 'INV'}-${2001 + s.sales.length}`, channel: 'pos', customerId, payment, discount, paymentStatus, createdAt: now() })
        if (r.error) return r
        set({ batches: r.batches, sales: [r.sale, ...s.sales], movements: [...r.movements, ...s.movements] })
        return { sale: r.sale }
      },
      collectDue: (saleId) => set((s) => ({ sales: s.sales.map((x) => (x.id === saleId ? { ...x, paymentStatus: 'paid' } : x)) })),
      recordSupplierPayment: (purchaseId, amount, method = 'Bank Transfer') => set((s) => ({
        purchases: s.purchases.map((p) => {
          if (p.id !== purchaseId) return p
          const due = p.total - p.paid
          const pay = Math.max(0, Math.min(due, Number(amount) || 0))
          if (!pay) return p
          const base = p.payments || (p.paid > 0 ? [{ id: uid('pay'), date: p.date, amount: p.paid, method: 'Recorded at purchase' }] : [])
          const paid = p.paid + pay
          return { ...p, paid, paymentStatus: paid >= p.total ? 'paid' : 'partial', payments: [...base, { id: uid('pay'), date: now(), amount: pay, method }] }
        }),
      })),
      refundSale: (id) => set((s) => {
        const sale = s.sales.find((x) => x.id === id)
        if (!sale || sale.refunded || sale.archived) return s
        const back = sale.lines.flatMap((l) => l.allocations)
        return {
          sales: s.sales.map((x) => (x.id === id ? { ...x, refunded: true } : x)),
          batches: s.batches.map((b) => { const a = back.find((x) => x.batchId === b.id); return a ? { ...b, qty: b.qty + a.qty } : b }),
          movements: [...back.map((a) => ({ id: uid('m'), productId: s.batches.find((b) => b.id === a.batchId)?.productId, batchId: a.batchId, type: 'return-in', qty: a.qty, ref: sale.invoiceNo, at: now() })), ...s.movements],
        }
      }),
      adjustStock: (batchId, delta, reason = 'adjustment', note = '') => {
        const b = get().batches.find((x) => x.id === batchId)
        if (!b) return { error: 'Batch not found' }
        if (b.qty + delta < 0) return { error: 'This would make stock negative.' } // never negative
        set((s) => ({
          batches: s.batches.map((x) => (x.id === batchId ? { ...x, qty: x.qty + delta } : x)),
          movements: [{ id: uid('m'), productId: b.productId, batchId, type: reason, qty: delta, ref: note || reason, at: now() }, ...s.movements],
        }))
        return { ok: true }
      },
      // manual stock-in: creates a new batch (use Purchases for supplier invoices)
      stockIn: (b) => set((s) => {
        const batch = { id: uid('b'), initialQty: b.qty, mfgDate: b.mfgDate || '', purchaseRef: 'Manual stock-in', ...b }
        return { batches: [...s.batches, batch], movements: [{ id: uid('m'), productId: b.productId, batchId: batch.id, type: 'stock-in', qty: b.qty, ref: b.note || 'Manual stock-in', at: now() }, ...s.movements] }
      }),

      // ---------- simple CRUD ----------
      saveProduct: (p) => set((s) => ({ products: s.products.some((x) => x.id === p.id) ? s.products.map((x) => (x.id === p.id ? { ...x, ...p } : x)) : [...s.products, { active: true, popularity: 0, ...p, id: p.id || uid('p') }] })),
      deleteProduct: (id) => set((s) => ({
        products: s.products.filter((x) => x.id !== id), batches: s.batches.filter((b) => b.productId !== id),
        cart: s.cart.filter((c) => c.productId !== id), wishlist: s.wishlist.filter((w) => w !== id),
      })),
      saveSupplier: (p) => set((s) => ({ suppliers: s.suppliers.some((x) => x.id === p.id) ? s.suppliers.map((x) => (x.id === p.id ? { ...x, ...p } : x)) : [...s.suppliers, { ...p, id: uid('s') }] })),
      saveExpense: (p) => set((s) => ({ expenses: s.expenses.some((x) => x.id === p.id) ? s.expenses.map((x) => (x.id === p.id ? { ...x, ...p } : x)) : [{ ...p, id: uid('e') }, ...s.expenses] })),
      deleteExpense: (id) => set((s) => ({ expenses: s.expenses.filter((x) => x.id !== id) })),
      saveStaff: (p) => set((s) => ({ staff: s.staff.some((x) => x.id === p.id) ? s.staff.map((x) => (x.id === p.id ? { ...x, ...p } : x)) : [...s.staff, { active: true, ...p, id: uid('st') }] })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetDemo: () => set({
        ...createSeed(), cart: [], wishlist: [], session: { customerId: 'c001', demo: true, loggedIn: false },
        addresses: [
          { id: 'a1', label: 'Home', address: 'House 12, Road 5', area: 'Dhanmondi', city: 'Dhaka' },
          { id: 'a2', label: 'Office', address: 'Level 4, Road 11, Block D', area: 'Banani', city: 'Dhaka' },
        ],
      }),
    }),
    {
      name: 'nobodhara-demo-v2',
      // deep-merge so older LocalStorage data (missing settings.notify, staff, ...) can't break newer code
      merge: (persisted, current) => ({
        ...current,
        ...persisted,
        settings: {
          ...current.settings,
          ...persisted?.settings,
          notify: { ...current.settings?.notify, ...persisted?.settings?.notify },
        },
        staff: persisted?.staff || current.staff,
      }),
    },
  ),
)
