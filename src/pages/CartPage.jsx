import { Link } from 'react-router-dom'
import { Trash2, ShoppingBag, FileText } from 'lucide-react'
import ProductImage from '@/components/ProductImage'
import QtyStepper from '@/components/QtyStepper'
import { Button } from '@/components/Button'
import { useDemoStore } from '@/store/useDemoStore'
import { availableQty } from '@/utils/inventory'
import { unitPrice, cartTotals } from '@/utils/calculations'
import { formatBDT } from '@/utils/currency'

export default function CartPage() {
  const { cart, products, batches, settings, setCartQty, removeFromCart } = useDemoStore()
  const items = cart.map((c) => ({ ...c, p: products.find((p) => p.id === c.productId) })).filter((i) => i.p)
  const totals = cartTotals(items.map((i) => ({ price: unitPrice(i.p), qty: i.qty })), settings)
  const hasRx = items.some((i) => i.p.rx)

  if (!items.length) {
    return (
      <div className="container py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-3 text-xl font-extrabold">Your cart is empty</h1>
        <p className="text-muted-foreground">Find medicines and healthcare essentials to get started.</p>
        <Button asChild size="lg" className="mt-5"><Link to="/products">Shop Medicines</Link></Button>
      </div>
    )
  }

  return (
    <div className="container py-5 md:py-8">
      <h1 className="text-2xl font-extrabold md:text-3xl">Shopping cart</h1>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-2.5">
          {items.map(({ p, qty }) => (
            <li key={p.id} className="flex gap-3 rounded-lg border border-border bg-card p-2.5 shadow-soft">
              <Link to={`/product/${p.id}`} className="w-20 shrink-0 overflow-hidden rounded-md"><ProductImage product={p} /></Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-2">
                  <Link to={`/product/${p.id}`} className="font-bold leading-snug">{p.brand} <span className="text-muted-foreground">{p.strength}</span></Link>
                  <button aria-label={`Remove ${p.brand}`} onClick={() => removeFromCart(p.id)} className="tap -mr-2 -mt-2 flex items-center justify-center text-muted-foreground hover:text-destructive"><Trash2 className="h-[18px] w-[18px]" /></button>
                </div>
                <p className="text-xs text-muted-foreground">{formatBDT(unitPrice(p))} each{p.rx && ' · Rx required'}</p>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <QtyStepper value={qty} max={availableQty(batches, p.id)} onChange={(v) => setCartQty(p.id, v)} />
                  <span className="font-extrabold text-primary-dark">{formatBDT(unitPrice(p) * qty)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-lg border border-border bg-card p-4 shadow-soft">
          <h2 className="font-extrabold">Order summary</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-semibold">{formatBDT(totals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="font-semibold">{totals.delivery ? formatBDT(totals.delivery) : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-border pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold text-primary-dark">{formatBDT(totals.total)}</dd></div>
          </dl>
          {totals.delivery > 0 && <p className="mt-2 text-xs text-muted-foreground">Free delivery on orders above {formatBDT(settings.freeDeliveryAbove)} (sample rule).</p>}
          {hasRx && <p className="mt-3 flex gap-2 rounded-md bg-warning/10 p-2.5 text-xs"><FileText className="h-4 w-4 shrink-0" />Your cart has prescription items. You will upload a prescription at checkout.</p>}
          <Button asChild size="lg" className="mt-4 w-full"><Link to="/checkout">Proceed to checkout</Link></Button>
          <Button asChild variant="ghost" className="mt-1 w-full"><Link to="/products">Continue shopping</Link></Button>
        </aside>
      </div>
    </div>
  )
}
