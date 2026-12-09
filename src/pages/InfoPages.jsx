import { Link } from 'react-router-dom'
import { Phone, MapPin, Clock, Mail } from 'lucide-react'
import ProductCard from '@/components/ProductCard'
import { EmptyState } from '@/components/PageBits'
import { Button } from '@/components/Button'
import { useDemoStore } from '@/store/useDemoStore'

const Page = ({ title, children }) => (
  <div className="container max-w-3xl py-6 md:py-10">
    <h1 className="text-2xl font-extrabold md:text-3xl">{title}</h1>
    <div className="mt-4 space-y-4 text-muted-foreground">{children}</div>
  </div>
)

export function AboutPage() {
  const s = useDemoStore((x) => x.settings)
  const rows = [[Phone, s.phone], [Mail, s.email], [MapPin, s.address], [Clock, s.hours]]
  return (
    <Page title="About Nobodhara">
      <p>Nobodhara (নবধারা) means &ldquo;a new stream&rdquo;. This demo imagines a neighbourhood pharmacy in Dhaka that makes everyday healthcare simple: clear product information, pharmacist-reviewed prescription orders and dependable delivery.</p>
      <p>Everything on this site is sample data for demonstration. Business details, prices, stock and reviews are placeholders and not real offers or claims.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {rows.map(([Icon, text]) => <li key={text} className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 text-foreground shadow-soft"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span className="text-sm">{text}</span></li>)}
      </ul>
      <Button asChild size="lg"><Link to="/prescription">Upload a prescription</Link></Button>
    </Page>
  )
}

export function OffersPage() {
  const products = useDemoStore((s) => s.products)
  const list = products.filter((p) => p.active && p.discount > 0).sort((a, b) => b.discount - a.discount)
  return (
    <div className="container py-5 md:py-8">
      <h1 className="text-2xl font-extrabold md:text-3xl">Offers</h1>
      <p className="mb-4 text-sm text-muted-foreground">Sample offer prices for the demo.</p>
      {list.length === 0 ? <EmptyState title="No offers right now" /> : <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
    </div>
  )
}

export const PrivacyPage = () => (
  <Page title="Privacy policy">
    <p>This is a demo storefront. Anything you type, including prescriptions, stays in your own browser (LocalStorage) and is never sent to a server.</p>
    <p>A real pharmacy would publish a full privacy policy covering personal and health information before going live. This page is a placeholder.</p>
  </Page>
)

export const TermsPage = () => (
  <Page title="Terms and conditions">
    <p>This website is a frontend prototype. Orders are simulated, payments are not processed and no medicines are sold or delivered.</p>
    <p>Prescription medicines require review by a licensed pharmacist in a real deployment. These terms are a placeholder until the business provides its own.</p>
  </Page>
)
