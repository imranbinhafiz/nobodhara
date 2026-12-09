import { Link, NavLink, Outlet } from 'react-router-dom'
import { ShoppingCart, Heart, User, Home, LayoutGrid, FileUp, Phone, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { useDemoStore } from '@/store/useDemoStore'
import { categories } from '@/data/categories'
import { cn } from '@/lib/utils'
import BrandLogo from '@/components/Logo'
import SearchSuggest from '@/components/SearchSuggest'
import { useT } from '@/utils/i18n'

const nav = [
  ['Home', '/'], ['Medicines', '/category/medicines'], ['Healthcare Products', '/category/healthcare'],
  ['Personal Care', '/category/personal'], ['Baby Care', '/category/baby-care'], ['Health Devices', '/category/devices'],
  ['Offers', '/offers'], ['About Us', '/about'],
]

export default function StoreLayout() {
  const t = useT()
  const cartCount = useDemoStore((s) => s.cart.reduce((n, i) => n + i.qty, 0))
  const wishCount = useDemoStore((s) => s.wishlist.length)
  const settings = useDemoStore((s) => s.settings)

  const Badge = ({ n }) => n > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">{n}</span>

  return (
    <div className="min-h-dvh">
      <div className="bg-primary-dark px-4 py-1.5 text-center text-xs text-white/90">
        Demo storefront with sample data ·{' '}
        <Link to="/admin" className="font-bold underline underline-offset-2">Open Admin Dashboard</Link>
      </div>

      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="container flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
          <BrandLogo />
          <div className="ml-auto flex items-center gap-1 md:order-3">
            <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="hidden items-center gap-1.5 px-2 text-sm font-semibold lg:flex"><Phone className="h-4 w-4" />{settings.phone}</a>
            <Link to="/wishlist" aria-label="Wishlist" className="tap relative flex items-center justify-center"><Heart className="h-5 w-5" /><Badge n={wishCount} /></Link>
            <Link to="/cart" aria-label="Cart" className="tap relative flex items-center justify-center"><ShoppingCart className="h-5 w-5" /><Badge n={cartCount} /></Link>
            <Link to="/account" aria-label="Account" className="tap hidden items-center justify-center md:flex"><User className="h-5 w-5" /></Link>
          </div>
          <SearchSuggest className="order-last w-full md:order-2 md:w-auto md:flex-1" />
        </div>
        <nav aria-label="Main" className="border-t border-border">
          <ul className="scrollbar-none container flex gap-1 overflow-x-auto py-1.5">
            {nav.map(([label, to]) => (
              <li key={to} className="shrink-0">
                <NavLink to={to} end={to === '/'} className={({ isActive }) => cn('block rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground', isActive && 'bg-mint text-primary-dark')}>{t(label)}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="pb-24 md:pb-0"><Outlet /></main>

      <footer className="mt-12 bg-primary-dark pb-28 pt-10 text-sm text-white/80 md:pb-10">
        <div className="container grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div><BrandLogo light /><p className="mt-3">Everyday healthcare essentials. Demo site — sample data only, no real orders.</p></div>
          <div className="space-y-1"><p className="font-bold text-white">{t('Contact')}</p><p className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 translate-y-0.5" />{settings.address}</p><p>{settings.phone}</p><p>{settings.hours}</p></div>
          <div><p className="font-bold text-white">Categories</p><ul className="mt-1 space-y-1">{categories.slice(0, 6).map((c) => <li key={c.slug}><Link to={`/category/${c.slug}`}>{c.name}</Link></li>)}</ul></div>
          <form onSubmit={(e) => { e.preventDefault(); e.target.reset(); toast.success('Thanks! (Demo — nothing was sent)') }}>
            <label htmlFor="nl" className="font-bold text-white">{t('Newsletter')}</label>
            <div className="mt-2 flex gap-2"><input id="nl" type="email" required placeholder="Your email" className="h-11 min-w-0 flex-1 rounded-md px-3 text-foreground" /><button className="h-11 rounded-md bg-mint px-4 font-bold text-primary-dark">Join</button></div>
            <p className="mt-4 space-x-3"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></p>
          </form>
        </div>
      </footer>

      {/* Mobile bottom tab bar — thumb-reachable primary navigation */}
      <nav aria-label="Quick" className="pb-safe fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card pt-1 md:hidden">
        {[['Home', '/', Home], ['Shop', '/products', LayoutGrid], ['Rx', '/prescription', FileUp], ['Cart', '/cart', ShoppingCart], ['Account', '/account', User]].map(([l, to, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cn('tap flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground', isActive && 'text-primary')}>
            <Icon className="h-5 w-5" />{t(l)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
