import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import ProductCard from '@/components/ProductCard'
import { EmptyState } from '@/components/PageBits'
import { Button } from '@/components/Button'
import { useDemoStore } from '@/store/useDemoStore'

export default function WishlistPage() {
  const { wishlist, products } = useDemoStore()
  const items = wishlist.map((id) => products.find((p) => p.id === id)).filter(Boolean)
  return (
    <div className="container py-5 md:py-8">
      <h1 className="text-2xl font-extrabold md:text-3xl">Wishlist</h1>
      <p className="mb-4 text-sm text-muted-foreground">{items.length} saved item{items.length === 1 ? '' : 's'}</p>
      {items.length === 0
        ? <EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any product to keep it here." action={<Button asChild><Link to="/products">Browse products</Link></Button>} />
        : <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
    </div>
  )
}
