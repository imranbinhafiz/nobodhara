import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import * as Menu from '@radix-ui/react-dropdown-menu'
import {
  LayoutDashboard, Package, Tags, Boxes, ClipboardList, Truck, Receipt, Store, ShoppingBag, Users, FileText, Wallet,
  CreditCard, BarChart3, UserCog, Settings, Bell, Search, PanelLeftClose, PanelLeftOpen, Menu as MenuIcon, Plus, X, ExternalLink, ChevronDown,
} from 'lucide-react'
import { useDemoStore } from '@/store/useDemoStore'
import { alertsOf } from '@/utils/analytics'
import { useT } from '@/utils/i18n'
import { LogoMark } from '@/components/Logo'
import { cn } from '@/lib/utils'

const NAV = [
  ['Overview', '/admin', LayoutDashboard, true],
  ['Products', '/admin/products', Package],
  ['Categories', '/admin/categories', Tags],
  ['Inventory', '/admin/inventory', Boxes],
  ['Purchases', '/admin/purchases', ClipboardList],
  ['Suppliers', '/admin/suppliers', Truck],
  ['Sales', '/admin/sales', Receipt],
  ['Point of Sale', '/admin/pos', Store],
  ['Orders', '/admin/orders', ShoppingBag],
  ['Customers', '/admin/customers', Users],
  ['Prescriptions', '/admin/prescriptions', FileText],
  ['Expenses', '/admin/expenses', Wallet],
  ['Payments', '/admin/payments', CreditCard],
  ['Reports', '/admin/reports', BarChart3],
  ['Staff & Roles', '/admin/staff', UserCog],
  ['Settings', '/admin/settings', Settings],
]

const QUICK = [['New sale (POS)', '/admin/pos'], ['New purchase', '/admin/purchases?new=1'], ['Add product', '/admin/products?new=1'], ['Add expense', '/admin/expenses?new=1']]

function SideNav({ collapsed, onNavigate }) {
  const t = useT()
  const alerts = useDemoStore((s) => s.orders.filter((o) => o.status === 'pending').length + s.prescriptions.filter((r) => r.status === 'awaiting-review').length)
  return (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-2 py-3">
      <ul className="space-y-0.5">
        {NAV.map(([label, to, Icon, end]) => (
          <li key={to}>
            <NavLink
              to={to} end={end} onClick={onNavigate} title={collapsed ? t(label) : undefined}
              className={({ isActive }) => cn('flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white', isActive && 'bg-white/15 text-white', collapsed && 'justify-center px-0')}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{t(label)}</span>}
              {!collapsed && label === 'Orders' && alerts > 0 && <span className="ml-auto rounded-full bg-warning px-1.5 text-[11px] font-bold text-foreground">{alerts}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function GlobalSearch() {
  const navigate = useNavigate()
  const { products, customers, orders } = useDemoStore()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (t.length < 2) return []
    return [
      ...products.filter((p) => `${p.brand} ${p.generic} ${p.barcode}`.toLowerCase().includes(t)).slice(0, 4).map((p) => ({ k: p.id, label: `${p.brand} ${p.strength}`, sub: 'Product', to: `/admin/products?q=${encodeURIComponent(p.brand)}` })),
      ...customers.filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(t)).slice(0, 3).map((c) => ({ k: c.id, label: c.name, sub: 'Customer', to: `/admin/customers?q=${encodeURIComponent(c.name)}` })),
      ...orders.filter((o) => o.id.toLowerCase().includes(t)).slice(0, 3).map((o) => ({ k: o.id, label: o.id, sub: 'Order', to: `/admin/orders?q=${o.id}` })),
    ]
  }, [q, products, customers, orders])
  const go = (to) => { setOpen(false); setQ(''); navigate(to) }
  return (
    <div className="relative min-w-0 flex-1 md:max-w-sm">
      <div className="flex h-10 items-center gap-2 rounded-md border border-border bg-card px-3 focus-within:border-primary">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          aria-label="Search products, customers, orders" placeholder="Search products, customers, orders…" className="h-full w-full bg-transparent outline-none"
        />
      </div>
      {open && q.trim().length >= 2 && (
        <ul className="absolute left-0 right-0 top-12 z-40 max-h-80 overflow-auto rounded-lg border border-border bg-card p-1 shadow-lift">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No matches</li>}
          {results.map((r) => (
            <li key={r.k}><button onMouseDown={(e) => e.preventDefault()} onClick={() => go(r.to)} className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-muted"><span className="truncate font-semibold">{r.label}</span><span className="text-xs text-muted-foreground">{r.sub}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

const menuItem = 'flex cursor-pointer items-center rounded-md px-3 py-2 text-sm font-semibold outline-none data-[highlighted]:bg-muted'
const menuBox = 'z-50 min-w-[220px] rounded-lg border border-border bg-card p-1 shadow-lift data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95'

function Notifications() {
  const navigate = useNavigate()
  const alerts = useDemoStore(alertsOf)
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button aria-label={`Notifications (${alerts.length})`} className="tap relative flex items-center justify-center rounded-md hover:bg-muted">
          <Bell className="h-5 w-5" />
          {alerts.length > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">{alerts.length}</span>}
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={6} className={menuBox}>
          <p className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Needs attention</p>
          {alerts.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">All clear.</p>}
          {alerts.map((a) => <Menu.Item key={a.id} className={menuItem} onSelect={() => navigate(a.to)}>{a.text}</Menu.Item>)}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

function QuickActions() {
  const navigate = useNavigate()
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button className="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-dark"><Plus className="h-4 w-4" /><span className="hidden sm:inline">New</span></button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={6} className={menuBox}>
          {QUICK.map(([l, to]) => <Menu.Item key={to} className={menuItem} onSelect={() => navigate(to)}>{l}</Menu.Item>)}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

const TITLES = Object.fromEntries(NAV.map(([l, to]) => [to, l]))

export default function AdminLayout() {
  const t = useT()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const base = '/' + pathname.split('/').slice(1, 3).join('/')
  const titleKey = TITLES[base] || 'Admin'
  const title = t(titleKey)

  useEffect(() => { setDrawer(false) }, [pathname])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const Brand = ({ small }) => (
    <Link to="/admin" className="flex items-center gap-2.5 px-4 py-4" aria-label="Nobodhara admin home">
      <LogoMark className="h-8 w-8 shrink-0" />
      {!small && <span className="leading-none"><span className="block font-display text-xl font-semibold text-white">Nobodhara</span><span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-widest text-white/55">Pharmacy admin</span></span>}
    </Link>
  )

  return (
    <div className="flex min-h-dvh bg-background">
      {/* desktop sidebar */}
      <aside className={cn('sticky top-0 hidden h-dvh shrink-0 flex-col bg-primary-dark transition-[width] duration-200 lg:flex', collapsed ? 'w-[68px]' : 'w-64')}>
        <Brand small={collapsed} />
        <SideNav collapsed={collapsed} />
        <button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="m-2 flex h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
          {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <><PanelLeftClose className="h-5 w-5" />Collapse</>}
        </button>
      </aside>

      {/* mobile drawer */}
      {drawer && <div className="fixed inset-0 z-40 bg-foreground/40 lg:hidden" onClick={() => setDrawer(false)} aria-hidden />}
      <aside className={cn('fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-primary-dark transition-transform duration-200 lg:hidden', drawer ? 'translate-x-0' : '-translate-x-full')} aria-hidden={!drawer} {...(!drawer && { inert: '' })}>
        <div className="flex items-center justify-between pr-2"><Brand /><button aria-label="Close menu" onClick={() => setDrawer(false)} className="tap flex items-center justify-center text-white/80"><X className="h-5 w-5" /></button></div>
        <SideNav onNavigate={() => setDrawer(false)} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="flex items-center gap-2 px-3 py-2 md:px-5">
            <button aria-label="Open menu" onClick={() => setDrawer(true)} className="tap flex items-center justify-center rounded-md hover:bg-muted lg:hidden"><MenuIcon className="h-5 w-5" /></button>
            <GlobalSearch />
            <div className="ml-auto flex items-center gap-1">
              <QuickActions />
              <Notifications />
              <Link to="/" className="hidden h-10 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-sm font-semibold hover:bg-muted md:inline-flex"><ExternalLink className="h-4 w-4" />{t('Customer View')}</Link>
              <Menu.Root>
                <Menu.Trigger asChild>
                  <button className="flex h-10 items-center gap-1.5 rounded-md pl-1 pr-2 hover:bg-muted" aria-label="Demo user menu">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-xs font-extrabold text-primary-dark">DA</span>
                    <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
                  </button>
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Content align="end" sideOffset={6} className={menuBox}>
                    <div className="px-3 py-2"><p className="text-sm font-bold">Demo Admin</p><p className="text-xs text-muted-foreground">Owner / Admin · simulated</p></div>
                    <Menu.Separator className="my-1 h-px bg-border" />
                    <Menu.Item asChild><Link to="/" className={menuItem}>Open Customer View</Link></Menu.Item>
                    <Menu.Item asChild><Link to="/admin/settings" className={menuItem}>Settings</Link></Menu.Item>
                  </Menu.Content>
                </Menu.Portal>
              </Menu.Root>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-3 pb-2 text-xs text-muted-foreground md:px-5">
            <Link to="/admin" className="hover:text-foreground">{t('Admin')}</Link>
            {titleKey !== 'Overview' && <><span>/</span><span className="font-semibold text-foreground">{title}</span></>}
            <span className="ml-auto rounded bg-warning/15 px-1.5 py-0.5 font-bold text-[#8a5a10]">{t('Demo data')}</span>
          </div>
        </header>
        <main className="flex-1 px-3 py-4 pb-10 md:px-5 md:py-6"><Outlet /></main>
      </div>
    </div>
  )
}
