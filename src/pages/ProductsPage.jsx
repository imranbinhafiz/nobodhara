import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { LayoutGrid, List, SlidersHorizontal, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import ProductCard from '@/components/ProductCard'
import ProductImage from '@/components/ProductImage'
import { Button } from '@/components/Button'
import { useDemoStore } from '@/store/useDemoStore'
import { categories, navGroups } from '@/data/categories'
import { manufacturers } from '@/data/products'
import { unitPrice } from '@/utils/calculations'
import { formatBDT } from '@/utils/currency'
import { availableQty } from '@/utils/inventory'
import { cn } from '@/lib/utils'

const PRICE = { '': 'Any price', '0-100': 'Under ৳100', '100-500': '৳100 – ৳500', '500-1500': '৳500 – ৳1,500', '1500-999999': 'Over ৳1,500' }
const SORT = { popular: 'Most popular', 'price-asc': 'Price: low to high', 'price-desc': 'Price: high to low', name: 'Name A–Z' }

const Sel = ({ label, value, onChange, options }) => (
  <label className="block text-sm font-semibold">
    {label}
    <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 h-11 w-full rounded-md border border-border bg-card px-3 font-normal">
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  </label>
)

function ProductRow({ p }) {
  const stock = useDemoStore((s) => availableQty(s.batches, p.id))
  const addToCart = useDemoStore((s) => s.addToCart)
  return (
    <article className="flex gap-3 rounded-lg border border-border bg-card p-2.5 shadow-soft">
      <Link to={`/product/${p.id}`} className="w-24 shrink-0 overflow-hidden rounded-md"><ProductImage product={p} /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link to={`/product/${p.id}`} className="font-bold">{p.brand} <span className="text-muted-foreground">{p.strength}</span></Link>
        <p className="truncate text-xs text-muted-foreground">{p.generic} · {p.manufacturer}</p>
        {p.rx && <span className="mt-1 w-fit rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-bold text-[#8a5a10]">Rx required</span>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-extrabold text-primary-dark">{formatBDT(unitPrice(p))}</span>
          <Button size="sm" disabled={!stock} onClick={() => { addToCart(p.id); toast.success(`${p.brand} added to cart`) }}>{stock ? 'Add' : 'Out of stock'}</Button>
        </div>
      </div>
    </article>
  )
}

export default function ProductsPage() {
  const { slug } = useParams()
  const [sp, setSp] = useSearchParams()
  const products = useDemoStore((s) => s.products)
  const q = (sp.get('q') || '').trim().toLowerCase()
  const [f, setF] = useState({ cat: '', mfr: '', price: '', sort: 'popular' })
  const [view, setView] = useState('grid')
  const [limit, setLimit] = useState(12)
  const [open, setOpen] = useState(false)
  const set = (k) => (v) => { setF((x) => ({ ...x, [k]: v })); setLimit(12) }

  const scope = useMemo(() => {
    if (!slug) return { title: q ? `Results for “${sp.get('q')}”` : 'All products', cats: null }
    const c = categories.find((x) => x.slug === slug)
    if (c) return { title: c.name, cats: [c.slug] }
    if (navGroups[slug]) return { title: navGroups[slug], cats: categories.filter((x) => x.nav === slug).map((x) => x.slug) }
    return null
  }, [slug, q, sp])

  const list = useMemo(() => {
    if (!scope) return []
    const [lo, hi] = f.price ? f.price.split('-').map(Number) : [0, Infinity]
    const catName = (s) => categories.find((c) => c.slug === s)?.name || ''
    const out = products.filter((p) => p.active
      && (!scope.cats || scope.cats.includes(p.category))
      && (!f.cat || p.category === f.cat) && (!f.mfr || p.manufacturer === f.mfr)
      && unitPrice(p) >= lo && unitPrice(p) <= hi
      && (!q || [p.brand, p.generic, p.manufacturer, p.strength, catName(p.category)].join(' ').toLowerCase().includes(q)))
    const by = { popular: (a, b) => b.popularity - a.popularity, 'price-asc': (a, b) => unitPrice(a) - unitPrice(b), 'price-desc': (a, b) => unitPrice(b) - unitPrice(a), name: (a, b) => a.brand.localeCompare(b.brand) }
    return out.sort(by[f.sort])
  }, [products, scope, f, q])

  if (!scope) return <div className="container py-20 text-center font-bold">Category not found. <Link to="/products" className="text-primary">Browse all products</Link></div>
  const clear = () => { setF({ cat: '', mfr: '', price: '', sort: 'popular' }); setSp({}); setLimit(12) }
  const catOptions = [['', 'All categories'], ...categories.filter((c) => !scope.cats || scope.cats.includes(c.slug)).map((c) => [c.slug, c.name])]

  return (
    <div className="container py-5 md:py-8">
      <div className="flex items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold md:text-3xl">{scope.title}</h1><p className="text-sm text-muted-foreground">{list.length} products</p></div>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" className="md:hidden" aria-label="Toggle filters" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal className="h-5 w-5" /></Button>
          {[['grid', LayoutGrid], ['list', List]].map(([v, Icon]) => (
            <Button key={v} variant={view === v ? 'soft' : 'outline'} size="icon" aria-label={`${v} view`} aria-pressed={view === v} onClick={() => setView(v)}><Icon className="h-5 w-5" /></Button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-6 md:grid-cols-[220px_1fr]">
        <aside className={cn('space-y-3 rounded-lg border border-border bg-card p-3 md:block md:self-start', open ? 'block' : 'hidden')}>
          <Sel label="Sort by" value={f.sort} onChange={set('sort')} options={Object.entries(SORT)} />
          <Sel label="Category" value={f.cat} onChange={set('cat')} options={catOptions} />
          <Sel label="Manufacturer" value={f.mfr} onChange={set('mfr')} options={[['', 'All manufacturers'], ...manufacturers.map((m) => [m, m])]} />
          <Sel label="Price" value={f.price} onChange={set('price')} options={Object.entries(PRICE)} />
          <Button variant="ghost" className="w-full" onClick={clear}>Clear all filters</Button>
        </aside>

        <div>
          {list.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-16 text-center">
              <SearchX className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 font-bold">No products found</p>
              <p className="text-sm text-muted-foreground">Try a different spelling or clear your filters.</p>
              <Button className="mt-4" variant="soft" onClick={clear}>Clear all filters</Button>
            </div>
          ) : view === 'grid' ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">{list.slice(0, limit).map((p) => <ProductCard key={p.id} product={p} />)}</div>
          ) : (
            <div className="space-y-2.5">{list.slice(0, limit).map((p) => <ProductRow key={p.id} p={p} />)}</div>
          )}
          {list.length > limit && <div className="mt-6 text-center"><Button variant="outline" size="lg" onClick={() => setLimit(limit + 12)}>Load more</Button></div>}
        </div>
      </div>
    </div>
  )
}
