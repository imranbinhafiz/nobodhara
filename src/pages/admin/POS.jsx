import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Barcode, CheckCircle2, Minus, PackageX, Plus, Printer, ShoppingCart, Trash2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { Input, Select } from '@/components/Field'
import { Modal } from '@/components/Modal'
import { EmptyState } from '@/components/PageBits'
import ProductImage from '@/components/ProductImage'
import Receipt from '@/components/Receipt'
import SearchBox from '@/components/SearchBox'
import { useDemoStore } from '@/store/useDemoStore'
import { categories } from '@/data/categories'
import { unitPrice } from '@/utils/calculations'
import { availableQty } from '@/utils/inventory'
import { formatBDT } from '@/utils/currency'
import { cn } from '@/lib/utils'

const METHODS = ['Cash', 'bKash', 'Nagad', 'Card', 'Pay later (due)']

function CartPanel({ idp, lines, onQty, onRemove, onClear, discount, setDiscount, payment, setPayment, customerId, setCustomerId, customers, rxAck, setRxAck, hasRx, subtotal, total, onComplete }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-extrabold">Current sale</h2>
        {lines.length > 0 && <button onClick={onClear} className="text-xs font-bold text-muted-foreground hover:text-destructive">Clear all</button>}
      </div>

      <div className="min-h-[120px] flex-1 overflow-y-auto">
        {lines.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="No items yet" text="Tap a product, or scan a barcode, to start a sale." />
        ) : (
          <ul className="divide-y divide-border">
            {lines.map(({ p, qty, max }) => (
              <li key={p.id} className="px-4 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="truncate text-sm font-bold">{p.brand} <span className="font-semibold text-muted-foreground">{p.strength}</span></p><p className="text-xs text-muted-foreground">{formatBDT(unitPrice(p))} each{p.rx && <span className="ml-1.5 font-bold text-[#8a5a10]">Rx</span>}</p></div>
                  <button aria-label={`Remove ${p.brand}`} onClick={() => onRemove(p.id)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-md border border-border" role="group" aria-label={`Quantity of ${p.brand}`}>
                    <button aria-label="Decrease" onClick={() => onQty(p.id, qty - 1)} className="flex h-9 w-9 items-center justify-center"><Minus className="h-3.5 w-3.5" /></button>
                    <input aria-label={`${p.brand} quantity`} inputMode="numeric" value={qty} onChange={(e) => onQty(p.id, Number(e.target.value.replace(/\D/g, '')) || 0)} className="h-9 w-10 bg-transparent text-center text-sm font-bold outline-none" />
                    <button aria-label="Increase" disabled={qty >= max} onClick={() => onQty(p.id, qty + 1)} className="flex h-9 w-9 items-center justify-center disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <span className="font-extrabold text-primary-dark">{formatBDT(unitPrice(p) * qty)}</span>
                </div>
                {qty >= max && <p className="mt-1 text-[11px] text-[#8a5a10]">Maximum available: {max}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2.5 border-t border-border bg-card px-4 py-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-semibold text-muted-foreground" htmlFor={`${idp}-cust`}>Customer
            <Select id={`${idp}-cust`} value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="mt-0.5 h-10">
              <option value="">Walk-in</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </label>
          <label className="text-xs font-semibold text-muted-foreground" htmlFor={`${idp}-pay`}>Payment
            <Select id={`${idp}-pay`} value={payment} onChange={(e) => setPayment(e.target.value)} className="mt-0.5 h-10">{METHODS.map((m) => <option key={m}>{m}</option>)}</Select>
          </label>
        </div>
        <label className="flex items-center justify-between gap-3 text-sm font-semibold" htmlFor={`${idp}-disc`}>Discount (৳)
          <Input id={`${idp}-disc`} type="number" inputMode="decimal" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="h-10 w-28 text-right" />
        </label>
        {hasRx && (
          <label className="flex items-start gap-2 rounded-md bg-warning/10 p-2.5 text-xs">
            <input type="checkbox" checked={rxAck} onChange={(e) => setRxAck(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#176B50]" />
            <span>This sale includes prescription (Rx) items. I confirm the prescription was checked by the pharmacist on duty. (Manual confirmation, demo only.)</span>
          </label>
        )}
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-semibold">{formatBDT(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd className="font-semibold">− {formatBDT(Math.min(Number(discount) || 0, subtotal))}</dd></div>
          <div className="flex justify-between border-t border-border pt-1.5 text-lg"><dt className="font-extrabold">Total</dt><dd className="font-extrabold text-primary-dark">{formatBDT(total)}</dd></div>
        </dl>
        <Button size="lg" className="w-full" disabled={!lines.length} onClick={onComplete}>Complete sale · {formatBDT(total)}</Button>
      </div>
    </div>
  )
}

export default function POS() {
  const { products, batches, customers, settings, sales, completePosSale } = useDemoStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [barcode, setBarcode] = useState('')
  const [cart, setCart] = useState([]) // [{ productId, qty }]
  const [discount, setDiscount] = useState('')
  const [payment, setPayment] = useState('Cash')
  const [customerId, setCustomerId] = useState('')
  const [rxAck, setRxAck] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [done, setDone] = useState(null)
  const barcodeRef = useRef(null)

  const stockOf = (id) => availableQty(batches, id)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return products
      .filter((p) => p.active && (!cat || p.category === cat)
        && (!t || `${p.brand} ${p.generic} ${p.strength} ${p.manufacturer} ${p.barcode}`.toLowerCase().includes(t)))
      .sort((a, b) => a.brand.localeCompare(b.brand))
  }, [products, q, cat])
  const usedCats = useMemo(() => categories.filter((c) => products.some((p) => p.active && p.category === c.slug)), [products])

  // cart lines always re-checked against live batch stock
  const lines = cart.map((c) => ({ ...c, p: products.find((x) => x.id === c.productId), max: stockOf(c.productId) })).filter((l) => l.p)
  const subtotal = lines.reduce((t, l) => t + unitPrice(l.p) * l.qty, 0)
  const disc = Math.min(Math.max(Number(discount) || 0, 0), subtotal)
  const total = Math.max(0, subtotal - disc)
  const hasRx = lines.some((l) => l.p.rx)
  const count = lines.reduce((n, l) => n + l.qty, 0)

  const add = (p) => {
    const max = stockOf(p.id)
    const cur = cart.find((c) => c.productId === p.id)?.qty || 0
    if (max <= 0) return toast.error(`${p.brand} is out of stock`)
    if (cur >= max) return toast.error(`Only ${max} available`)
    setCart(cur ? cart.map((c) => (c.productId === p.id ? { ...c, qty: cur + 1 } : c)) : [...cart, { productId: p.id, qty: 1 }])
  }
  const setQty = (id, qty) => {
    const max = stockOf(id)
    if (qty <= 0) return setCart(cart.filter((c) => c.productId !== id))
    if (qty > max) toast.error(`Only ${max} available`)
    setCart(cart.map((c) => (c.productId === id ? { ...c, qty: Math.min(qty, max) } : c)))
  }
  const scan = (e) => {
    e.preventDefault()
    const code = barcode.trim()
    if (!code) return
    const p = products.find((x) => x.active && x.barcode === code)
    if (!p) toast.error('No product with that barcode')
    else { add(p); toast.success(`${p.brand} added`) }
    setBarcode(''); barcodeRef.current?.focus()
  }

  const complete = () => {
    if (!lines.length) return
    const bad = lines.find((l) => l.qty > l.max)
    if (bad) return toast.error(`Not enough stock for ${bad.p.brand}`)
    if (hasRx && !rxAck) return toast.error('Confirm the prescription check for Rx items first.')
    const due = payment === 'Pay later (due)'
    if (due && !customerId) return toast.error('Choose a customer to sell on credit.')
    const res = completePosSale({
      lines: lines.map((l) => ({ productId: l.p.id, name: `${l.p.brand} ${l.p.strength}`, qty: l.qty, unitPrice: unitPrice(l.p) })),
      customerId: customerId || null, discount: disc, payment: due ? 'On credit' : payment, paymentStatus: due ? 'unpaid' : 'paid',
    })
    if (res.error) return toast.error(res.error)
    setDone(res.sale.id)
    setCart([]); setDiscount(''); setRxAck(false); setCartOpen(false); setPayment('Cash'); setCustomerId('')
  }

  const sale = done ? sales.find((s) => s.id === done) : null
  const panel = (idp) => (
    <CartPanel idp={idp} lines={lines} onQty={setQty} onRemove={(id) => setCart(cart.filter((c) => c.productId !== id))} onClear={() => { setCart([]); setRxAck(false) }}
      discount={discount} setDiscount={setDiscount} payment={payment} setPayment={setPayment} customerId={customerId} setCustomerId={setCustomerId} customers={customers}
      rxAck={rxAck} setRxAck={setRxAck} hasRx={hasRx} subtotal={subtotal} total={total} onComplete={complete} />
  )

  return (
    <div className="-mx-1 grid gap-4 pb-16 lg:grid-cols-[1fr_380px] lg:pb-0">
      <div className="min-w-0 space-y-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
          <SearchBox value={q} onChange={setQ} placeholder="Search medicine, generic, manufacturer…" label="Search products" />
          <form onSubmit={scan} className="flex h-11 items-center gap-2 rounded-md border border-border bg-card px-3 focus-within:border-primary">
            <Barcode className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input ref={barcodeRef} value={barcode} onChange={(e) => setBarcode(e.target.value)} inputMode="numeric" aria-label="Barcode" placeholder="Scan or type barcode ↵" className="h-full w-full bg-transparent outline-none" />
          </form>
        </div>
        <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Categories">
          {[{ slug: '', name: 'All' }, ...usedCats].map((c) => (
            <button key={c.slug} role="tab" aria-selected={cat === c.slug} onClick={() => setCat(c.slug)} className={cn('h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold', cat === c.slug ? 'bg-primary text-white' : 'bg-card text-muted-foreground ring-1 ring-inset ring-border hover:bg-muted')}>{c.name}</button>
          ))}
        </div>

        {list.length === 0 ? <EmptyState icon={PackageX} title="No products found" text="Try another search or category." /> : (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => {
              const stock = stockOf(p.id)
              const inCart = cart.find((c) => c.productId === p.id)?.qty || 0
              return (
                <li key={p.id}>
                  <button disabled={stock <= 0} onClick={() => add(p)} aria-label={`Add ${p.brand} ${p.strength}${stock <= 0 ? ' (out of stock)' : ''}`}
                    className={cn('relative flex h-full w-full flex-col overflow-hidden rounded-lg border bg-card text-left shadow-soft transition-shadow hover:shadow-lift active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-55', inCart ? 'border-primary' : 'border-border')}>
                    <div className="w-full"><ProductImage product={p} className="!aspect-[5/3]" /></div>
                    {inCart > 0 && <span className="absolute right-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-white">{inCart}</span>}
                    <div className="flex flex-1 flex-col p-2.5">
                      <p className="line-clamp-2 text-sm font-bold leading-snug">{p.brand} <span className="font-semibold text-muted-foreground">{p.strength}</span></p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{p.rx && <span className="rounded bg-warning/15 px-1 font-bold text-[#8a5a10]">Rx</span>}<span className={cn(stock <= 0 ? 'font-bold text-destructive' : stock <= p.minStock ? 'font-bold text-[#a8650a]' : '')}>{stock <= 0 ? 'Out of stock' : `${stock} in stock`}</span></p>
                      <p className="mt-auto pt-1.5 font-extrabold text-primary-dark">{formatBDT(unitPrice(p))}</p>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <aside className="hidden h-fit overflow-hidden rounded-lg border border-border bg-card shadow-soft lg:sticky lg:top-28 lg:block lg:max-h-[calc(100dvh-8rem)]">{panel('d')}</aside>

      {/* phone: floating cart bar + sheet */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-3 pt-2 lg:hidden">
        <Button size="lg" className="w-full justify-between" onClick={() => setCartOpen(true)}><span className="flex items-center gap-2"><ShoppingCart className="h-5 w-5" />Cart ({count})</span><span>{formatBDT(total)}</span></Button>
      </div>
      <Modal open={cartOpen} onOpenChange={setCartOpen} title="Current sale">
        <div className="-mx-4 -my-4">{cartOpen && panel('m')}</div>
      </Modal>

      <Modal open={!!sale} onOpenChange={(o) => !o && setDone(null)} title="Sale completed" description="Stock was reduced using earliest-expiry-first (FEFO) batches.">
        {sale && (
          <div className="space-y-4">
            <p className="flex items-center justify-center gap-2 rounded-md bg-mint p-2.5 font-extrabold text-primary-dark"><CheckCircle2 className="h-5 w-5" />{sale.invoiceNo} · {formatBDT(sale.total)}</p>
            <Receipt sale={sale} settings={settings} customer={customers.find((c) => c.id === sale.customerId)} />
            <div className="flex gap-2">
              <Button variant="outline" size="lg" className="flex-1" onClick={() => window.print()}><Printer className="h-4 w-4" />Print</Button>
              <Button size="lg" className="flex-1" onClick={() => setDone(null)}>New sale</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
