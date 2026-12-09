import { Link } from 'react-router-dom'
import { Heart, Plus } from 'lucide-react'
import { toast } from 'sonner'
import ProductImage from './ProductImage'
import { Button } from './Button'
import { useDemoStore } from '@/store/useDemoStore'
import { availableQty } from '@/utils/inventory'
import { unitPrice } from '@/utils/calculations'
import { formatBDT } from '@/utils/currency'
import { cn } from '@/lib/utils'

export default function ProductCard({ product: p }) {
  const stock = useDemoStore((s) => availableQty(s.batches, p.id))
  const wished = useDemoStore((s) => s.wishlist.includes(p.id))
  const addToCart = useDemoStore((s) => s.addToCart)
  const toggleWishlist = useDemoStore((s) => s.toggleWishlist)
  const price = unitPrice(p)

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-soft transition-shadow hover:shadow-lift">
      <Link to={`/product/${p.id}`} className="block" aria-label={`View ${p.brand} ${p.strength}`}>
        <ProductImage product={p} />
      </Link>
      <button
        onClick={() => toggleWishlist(p.id)}
        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-card/90"
      >
        <Heart className={cn('h-[18px] w-[18px]', wished ? 'fill-destructive text-destructive' : 'text-muted-foreground')} />
      </button>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex flex-wrap gap-1">
          {p.rx && <span className="rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-bold text-[#8a5a10]">Rx required</span>}
          {p.discount > 0 && <span className="rounded bg-mint px-1.5 py-0.5 text-[11px] font-bold text-primary-dark">{p.discount}% off</span>}
        </div>
        <Link to={`/product/${p.id}`} className="font-bold leading-snug">
          {p.brand} <span className="font-semibold text-muted-foreground">{p.strength}</span>
        </Link>
        <p className="line-clamp-1 text-xs text-muted-foreground">{p.generic} · {p.manufacturer}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="leading-tight">
            <div className="font-extrabold text-primary-dark">{formatBDT(price)}</div>
            {p.discount > 0 && <div className="text-xs text-muted-foreground line-through">{formatBDT(p.price)}</div>}
          </div>
          <Button
            size="icon" variant={stock ? 'default' : 'outline'} disabled={!stock}
            aria-label={`Add ${p.brand} to cart`}
            onClick={() => { addToCart(p.id); toast.success(`${p.brand} added to cart`) }}
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
        {!stock && <p className="text-xs font-semibold text-destructive">Out of stock</p>}
      </div>
    </article>
  )
}
