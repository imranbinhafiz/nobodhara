import { Link } from 'react-router-dom'
import { useDemoStore } from '@/store/useDemoStore'
import ProductImage from './ProductImage'
import { unitPrice } from '@/utils/calculations'
import { formatBDT } from '@/utils/currency'

export function Promo() {
  const products = useDemoStore((s) => s.products)
  const picks = products.filter((p) => p.active && p.discount > 0).sort((a, b) => b.discount - a.discount).slice(0, 3)
  if (!picks.length) return null
  return (
    <section className="container mt-10 md:mt-14">
      <div className="grid gap-4 rounded-lg bg-primary-dark p-5 text-white md:grid-cols-[1fr_1.4fr] md:items-center md:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-white/60">This week&apos;s selection</p>
          <h2 className="mt-1 font-display text-2xl font-semibold md:text-3xl">Everyday essentials, thoughtfully priced</h2>
          <p className="mt-2 text-sm text-white/75">A small selection of household healthcare items with sample offer prices.</p>
          <Link to="/offers" className="mt-4 inline-flex h-11 items-center rounded-md bg-mint px-5 text-sm font-bold text-primary-dark">See all offers</Link>
        </div>
        <ul className="grid grid-cols-3 gap-2.5">
          {picks.map((p) => (
            <li key={p.id}>
              <Link to={`/product/${p.id}`} className="block overflow-hidden rounded-lg bg-card text-foreground">
                <ProductImage product={p} />
                <div className="p-2">
                  <p className="line-clamp-1 text-xs font-bold">{p.brand}</p>
                  <p className="text-sm font-extrabold text-primary-dark">{formatBDT(unitPrice(p))}</p>
                  <p className="text-[11px] text-muted-foreground line-through">{formatBDT(p.price)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const why = [
  ['Shopping made simple', 'Search by brand, generic name or strength and reorder in a few taps.'],
  ['Authenticity is our commitment', 'We aim to source only from listed, licensed suppliers. (Demo placeholder)'],
  ['Pharmacist-assisted ordering', 'Prescription orders are reviewed by a pharmacist before they are confirmed.'],
  ['Support that picks up', 'Call or message the pharmacy team about any order.'],
]

export function WhyChoose() {
  return (
    <section className="container mt-10 md:mt-14">
      <h2 className="text-xl font-extrabold md:text-2xl">Why choose Nobodhara</h2>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {why.map(([t, d], i) => (
          <li key={t} className="rounded-lg border border-border bg-card p-4 shadow-soft">
            <span className="font-display text-3xl font-semibold text-primary/40">0{i + 1}</span>
            <p className="mt-1 font-bold">{t}</p>
            <p className="mt-1 text-sm text-muted-foreground">{d}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

const voices = [
  ['Sample customer, Dhanmondi', 'Ordering was straightforward and the status updates were easy to follow.'],
  ['Sample customer, Uttara', 'I liked that the prescription upload explained each step clearly.'],
  ['Sample customer, Mirpur', 'The search found what I wanted quickly, even with only the generic name.'],
]

export function Testimonials() {
  return (
    <section className="container mt-10 md:mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-extrabold md:text-2xl">What customers might say</h2>
        <p className="text-xs font-semibold text-muted-foreground">Sample testimonials for the demo, not real reviews</p>
      </div>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {voices.map(([who, text]) => (
          <li key={who} className="rounded-lg border border-border bg-card p-4 shadow-soft">
            <p className="text-sm">&ldquo;{text}&rdquo;</p>
            <p className="mt-3 text-xs font-bold text-muted-foreground">{who}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
