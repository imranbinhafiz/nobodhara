import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardHeader, EmptyState } from '@/components/PageBits'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { categories } from '@/data/categories'
import { categorySales, dailySeries, dashboardKpis, expiringBatches, lowStockProducts, monthlySeries, topProducts } from '@/utils/analytics'
import { formatBDT, formatNumber } from '@/utils/currency'
import { formatDate, formatDateTime, daysUntil } from '@/utils/date'

const GREEN = '#176B50', AMBER = '#E8A23A'
const PIE = ['#104B3B', '#176B50', '#3E9274', '#74B79C', '#A8D4C0', '#E8A23A', '#B5BDB8']
const compact = (n) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : n)
const tip = { contentStyle: { borderRadius: 8, border: '1px solid #E8ECE8', fontSize: 12 }, formatter: (v) => formatBDT(v) }
const axis = { tick: { fontSize: 11, fill: '#737C76' }, axisLine: false, tickLine: false }

function Kpi({ label, value, hint, to, tone }) {
  return (
    <Link to={to} className="rounded-lg border border-border bg-card p-3.5 shadow-soft transition-shadow hover:shadow-lift md:p-4">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className={`mt-1 text-xl font-extrabold md:text-2xl ${tone === 'warn' ? 'text-[#a8650a]' : 'text-primary-dark'}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </Link>
  )
}

const ChartCard = ({ title, subtitle, children }) => (
  <Card>
    <CardHeader title={title} subtitle={subtitle} />
    <div className="h-64 px-2 pb-3 pt-4 md:h-72">{children}</div>
  </Card>
)

const Row = ({ left, sub, right, to }) => {
  const body = (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
      <div className="min-w-0"><p className="truncate font-semibold">{left}</p>{sub && <p className="truncate text-xs text-muted-foreground">{sub}</p>}</div>
      <div className="shrink-0 text-right">{right}</div>
    </div>
  )
  return <li>{to ? <Link to={to} className="block hover:bg-muted/50">{body}</Link> : body}</li>
}

export const MOVE = { 'stock-in': 'Manual stock-in', 'stock-out': 'Manual stock-out', 'purchase-in': 'Purchase in', 'sale-out': 'Sale out', 'return-in': 'Return in', adjustment: 'Adjustment', damaged: 'Damaged', expired: 'Expired write-off', returned: 'Returned to supplier' }

export default function Overview() {
  const s = useDemoStore()
  const k = useMemo(() => dashboardKpis(s), [s.sales, s.products, s.batches, s.orders])
  const daily = useMemo(() => dailySeries(s.sales, 14), [s.sales])
  const monthly = useMemo(() => monthlySeries(s, 6), [s.sales, s.purchases, s.expenses])
  const cats = useMemo(() => categorySales(s.sales, s.products, categories), [s.sales, s.products])
  const top = useMemo(() => topProducts(s.sales, 5), [s.sales])
  const low = useMemo(() => lowStockProducts(s.products, s.batches).slice(0, 5), [s.products, s.batches])
  const expiring = useMemo(() => expiringBatches(s.batches).slice(0, 5), [s.batches])
  const pendingAll = s.orders.filter((o) => o.status === 'pending')
  const pending = pendingAll.slice(0, 5)
  const recentSales = [...s.sales].filter((x) => !x.archived).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
  const recentPurchases = [...s.purchases].filter((x) => !x.archived).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const pname = (id) => s.products.find((p) => p.id === id)
  const supplier = (id) => s.suppliers.find((x) => x.id === id)?.company || '—'

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 md:gap-3 lg:grid-cols-4">
        <Kpi label="Today's sales" value={formatBDT(k.todaySales)} hint="Excludes refunds" to="/admin/sales" />
        <Kpi label="This month's sales" value={formatBDT(k.monthSales)} to="/admin/reports" />
        <Kpi label="Total products" value={formatNumber(k.totalProducts)} hint="Active catalogue" to="/admin/products" />
        <Kpi label="Inventory units" value={formatNumber(k.units)} hint="Sellable, from batches" to="/admin/inventory" />
        <Kpi label="Inventory value" value={formatBDT(k.value)} hint="At purchase cost" to="/admin/inventory" />
        <Kpi label="Online orders" value={formatNumber(k.orders)} hint={`${pendingAll.length} pending`} to="/admin/orders" />
        <Kpi label="Low-stock items" value={k.low} hint="At or below minimum" to="/admin/inventory" tone={k.low ? 'warn' : undefined} />
        <Kpi label="Expiring soon" value={k.expiring} hint="Batches within 90 days" to="/admin/inventory" tone={k.expiring ? 'warn' : undefined} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Daily sales" subtitle="Last 14 days">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={daily} margin={{ left: -12, right: 8 }}>
              <defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={GREEN} stopOpacity={0.22} /><stop offset="100%" stopColor={GREEN} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#EEF1EE" vertical={false} />
              <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={24} />
              <YAxis {...axis} tickFormatter={compact} />
              <Tooltip {...tip} />
              <Area type="monotone" dataKey="sales" name="Sales" stroke={GREEN} strokeWidth={2} fill="url(#gs)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly revenue" subtitle="Last 6 months (earlier months are archived sample data)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ left: -12, right: 8 }}>
              <CartesianGrid stroke="#EEF1EE" vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis {...axis} tickFormatter={compact} />
              <Tooltip {...tip} cursor={{ fill: '#F2F6F3' }} />
              <Bar dataKey="revenue" name="Revenue" fill={GREEN} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Sales by category">
          {cats.length === 0 ? <EmptyState title="No sales yet" /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={cats.slice(0, 7)} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="82%" paddingAngle={2}>
                  {cats.slice(0, 7).map((c, i) => <Cell key={c.slug} fill={PIE[i % PIE.length]} />)}
                </Pie>
                <Tooltip {...tip} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Purchases vs sales" subtitle="Monthly comparison">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ left: -12, right: 8 }}>
              <CartesianGrid stroke="#EEF1EE" vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis {...axis} tickFormatter={compact} />
              <Tooltip {...tip} cursor={{ fill: '#F2F6F3' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="revenue" name="Sales" fill={GREEN} radius={[4, 4, 0, 0]} />
              <Bar dataKey="purchases" name="Purchases" fill={AMBER} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Card>
        <CardHeader title="Top-selling products" subtitle="By revenue, all recorded sales" />
        <ul className="divide-y divide-border">
          {top.map((t, i) => <Row key={t.productId} left={`${i + 1}. ${t.name}`} sub={`${t.qty} units sold`} right={<span className="font-bold text-primary-dark">{formatBDT(t.revenue)}</span>} />)}
          {top.length === 0 && <li className="p-4 text-sm text-muted-foreground">No sales yet.</li>}
        </ul>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Pending online orders" action={<Link to="/admin/orders" className="text-sm font-bold text-primary">View all</Link>} />
          <ul className="divide-y divide-border">
            {pending.map((o) => <Row key={o.id} to="/admin/orders" left={`${o.id} · ${o.address.name}`} sub={formatDateTime(o.createdAt)} right={<><p className="font-bold">{formatBDT(o.total)}</p>{o.prescriptionId && <span className="text-[11px] font-bold text-[#8a5a10]">Rx</span>}</>} />)}
            {pending.length === 0 && <li className="p-4 text-sm text-muted-foreground">No pending orders.</li>}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Recent sales" action={<Link to="/admin/sales" className="text-sm font-bold text-primary">View all</Link>} />
          <ul className="divide-y divide-border">
            {recentSales.map((x) => <Row key={x.id} left={x.invoiceNo} sub={`${formatDateTime(x.createdAt)} · ${x.channel === 'pos' ? 'POS' : 'Online'}`} right={<><p className="font-bold">{formatBDT(x.total)}</p>{x.refunded && <StatusBadge status="refunded" />}</>} />)}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Low-stock alerts" action={<Link to="/admin/purchases?new=1" className="text-sm font-bold text-primary">Restock</Link>} />
          <ul className="divide-y divide-border">
            {low.map(({ p, qty }) => <Row key={p.id} left={`${p.brand} ${p.strength}`} sub={`Minimum ${p.minStock}`} right={<StatusBadge status={qty === 0 ? 'out' : 'low'} label={`${qty} left`} />} />)}
            {low.length === 0 && <li className="p-4 text-sm text-muted-foreground">Stock levels look healthy.</li>}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Approaching expiry" action={<Link to="/admin/inventory" className="text-sm font-bold text-primary">Inventory</Link>} />
          <ul className="divide-y divide-border">
            {expiring.map((b) => <Row key={b.id} left={`${pname(b.productId)?.brand || 'Product'} · ${b.batchNo}`} sub={`${b.qty} units · expires ${formatDate(b.expiry)}`} right={<StatusBadge status="near-expiry" label={`${daysUntil(b.expiry)} days`} />} />)}
            {expiring.length === 0 && <li className="p-4 text-sm text-muted-foreground">Nothing expiring soon.</li>}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Recent purchases" action={<Link to="/admin/purchases" className="text-sm font-bold text-primary">View all</Link>} />
          <ul className="divide-y divide-border">
            {recentPurchases.map((p) => <Row key={p.id} left={p.invoiceNo} sub={`${supplier(p.supplierId)} · ${formatDate(p.date)}`} right={<><p className="font-bold">{formatBDT(p.total)}</p><StatusBadge status={p.paymentStatus} /></>} />)}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Recent stock movements" action={<Link to="/admin/inventory" className="text-sm font-bold text-primary">History</Link>} />
          <ul className="divide-y divide-border">
            {[...s.movements].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5).map((m) => (
              <Row key={m.id} left={pname(m.productId)?.brand || 'Product'} sub={`${MOVE[m.type] || m.type} · ${m.ref}`} right={<span className={`font-bold ${m.qty < 0 ? 'text-destructive' : 'text-primary'}`}>{m.qty > 0 ? '+' : ''}{m.qty}</span>} />
            ))}
          </ul>
        </Card>
      </div>
      <p className="text-xs text-muted-foreground">All figures are calculated from the sample transactions in this browser. Estimates only.</p>
    </div>
  )
}
