import { Link } from 'react-router-dom'
import { ShieldCheck, ClipboardCheck, Truck, Headset, Upload, Search } from 'lucide-react'
import ProductCard from '@/components/ProductCard'
import { CategoryImage } from '@/components/ProductImage'
import { Button } from '@/components/Button'
import { useDemoStore } from '@/store/useDemoStore'
import { categories } from '@/data/categories'
import { Promo, WhyChoose, Testimonials } from '@/components/HomeSections'

const trust = [
  [ShieldCheck, 'Genuine products', 'Sourced from listed suppliers'],
  [ClipboardCheck, 'Pharmacist review', 'For prescription orders'],
  [Truck, 'Easy ordering', 'Delivered to your door'],
  [Headset, 'Customer support', 'Call or message us'],
]
const steps = ['Upload prescription', 'Pharmacist review', 'Order confirmation', 'Delivery']

const Section = ({ title, link, children }) => (
  <section className="container mt-10 md:mt-14">
    <div className="mb-4 flex items-end justify-between">
      <h2 className="text-xl font-extrabold md:text-2xl">{title}</h2>
      {link && <Link to={link[1]} className="text-sm font-bold text-primary">{link[0]}</Link>}
    </div>
    {children}
  </section>
)

export default function HomePage() {
  const products = useDemoStore((s) => s.products)
  const popular = [...products].filter((p) => p.active).sort((a, b) => b.popularity - a.popularity).slice(0, 8)

  return (
    <>
      <section className="bg-mint">
        <div className="container py-8 md:py-14">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold leading-tight text-primary-dark md:text-5xl">Your health, cared for every day.</h1>
            <p className="mt-3 max-w-md text-muted-foreground md:text-lg">Find trusted medicines and everyday healthcare essentials, conveniently delivered to your doorstep.</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg"><Link to="/products"><Search className="h-5 w-5" />Shop Medicines</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/prescription"><Upload className="h-5 w-5" />Upload Prescription</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container -mt-5 md:mt-6">
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {trust.map(([Icon, t, d]) => (
            <li key={t} className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 shadow-soft">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div><p className="text-sm font-bold">{t}</p><p className="text-xs text-muted-foreground">{d}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <Section title="Shop by category">
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {categories.map((c) => {
            return (
              <Link key={c.slug} to={`/category/${c.slug}`} className="overflow-hidden rounded-lg border border-border bg-card shadow-soft transition-shadow hover:shadow-lift">
                <CategoryImage slug={c.slug} name={c.name} className="aspect-[4/3]" />
                <p className="p-2 text-center text-xs font-bold leading-tight sm:text-sm">{c.name}</p>
              </Link>
            )
          })}
        </div>
      </Section>

      <Section title="Popular products" link={['View all', '/products']}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{popular.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </Section>

      <section className="container mt-10 md:mt-14">
        <div className="rounded-lg border border-border bg-card p-5 shadow-soft md:p-8">
          <h2 className="text-xl font-extrabold md:text-2xl">Have a prescription?</h2>
          <p className="mt-1 text-muted-foreground">Upload it and our pharmacist team will review it before your order is confirmed.</p>
          <ol className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-sm font-extrabold text-primary-dark">{i + 1}</span>
                <span className="text-sm font-semibold">{s}</span>
              </li>
            ))}
          </ol>
          <Button asChild size="lg" className="mt-5 w-full sm:w-auto"><Link to="/prescription"><Upload className="h-5 w-5" />Upload Prescription</Link></Button>
        </div>
      </section>

      <Promo />
      <WhyChoose />
      <Testimonials />
    </>
  )
}
