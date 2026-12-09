import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Heart, ShoppingCart, FileText } from 'lucide-react'
import { toast } from 'sonner'
import ProductImage from '@/components/ProductImage'
import ProductCard from '@/components/ProductCard'
import QtyStepper from '@/components/QtyStepper'
import { Button } from '@/components/Button'
import { useDemoStore } from '@/store/useDemoStore'
import { categories } from '@/data/categories'
import { availableQty } from '@/utils/inventory'
import { unitPrice } from '@/utils/calculations'
import { formatBDT } from '@/utils/currency'
import { cn } from '@/lib/utils'

export default function ProductDetailPage() {
  const { id } = useParams()
  const p = useDemoStore((s) => s.products.find((x) => x.id === id))
  const products = useDemoStore((s) => s.products)
  const stock = useDemoStore((s) => (p ? availableQty(s.batches, p.id) : 0))
  const wished = useDemoStore((s) => s.wishlist.includes(id))
  const { addToCart, toggleWishlist } = useDemoStore.getState()
  const [qty, setQty] = useState(1)

  if (!p) return <div className="container py-20 text-center font-bold">Product not found. <Link to="/products" className="text-primary">Browse products</Link></div>

  const cat = categories.find((c) => c.slug === p.category)
  const related = products.filter((x) => x.category === p.category && x.id !== p.id && x.active).slice(0, 4)
  const rows = [['Brand', p.brand], ['Generic name', p.generic], ['Manufacturer', p.manufacturer], ['Strength', p.strength], ['Dosage form', p.form], ['Pack size', p.pack], ['Category', cat?.name]]
  const add = () => { for (let i = 0; i < qty; i++) addToCart(p.id); toast.success(`${qty} × ${p.brand} added to cart`) }

  return (
    <div className="container py-5 md:py-8">
      <p className="mb-3 text-sm text-muted-foreground"><Link to="/products">Products</Link> / <Link to={`/category/${p.category}`}>{cat?.name}</Link></p>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-border"><ProductImage product={p} /></div>
        <div>
          {p.rx && <span className="rounded bg-warning/15 px-2 py-1 text-xs font-bold text-[#8a5a10]">Prescription required</span>}
          <h1 className="mt-2 text-2xl font-extrabold md:text-3xl">{p.brand} <span className="text-muted-foreground">{p.strength}</span></h1>
          <p className="text-muted-foreground">{p.generic} · {p.pack}</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-primary-dark">{formatBDT(unitPrice(p))}</span>
            {p.discount > 0 && <><span className="text-muted-foreground line-through">{formatBDT(p.price)}</span><span className="rounded bg-mint px-1.5 py-0.5 text-xs font-bold text-primary-dark">{p.discount}% off</span></>}
          </div>
          <p className={cn('mt-1 text-sm font-semibold', stock ? 'text-primary' : 'text-destructive')}>
            {stock === 0 ? 'Out of stock (demo)' : stock <= p.minStock ? `Low stock — ${stock} left (demo)` : 'In stock (demo)'}
          </p>

          {p.rx && (
            <div className="mt-4 flex gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
              <FileText className="mt-0.5 h-5 w-5 shrink-0" />
              <p>This item needs a valid prescription. You will upload it at checkout and a pharmacist reviews it before your order is confirmed.</p>
            </div>
          )}

          <div className="mt-5 flex items-center gap-2">
            <QtyStepper value={qty} onChange={setQty} max={Math.max(stock, 1)} />
            <Button size="lg" className="flex-1" disabled={!stock} onClick={add}><ShoppingCart className="h-5 w-5" />Add to Cart</Button>
            <Button variant="outline" size="icon" className="h-12 w-12" aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => toggleWishlist(p.id)}>
              <Heart className={cn('h-5 w-5', wished && 'fill-destructive text-destructive')} />
            </Button>
          </div>

          <dl className="mt-6 divide-y divide-border rounded-lg border border-border bg-card text-sm">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-3 py-2.5"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
          </dl>
          <h2 className="mt-6 font-bold">About this product</h2>
          <p className="mt-1 text-sm text-muted-foreground">{p.description} Always follow your doctor's or pharmacist's advice and the product label.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-extrabold">Related products</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
    </div>
  )
}
