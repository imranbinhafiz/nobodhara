import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, Info } from 'lucide-react'
import { Button } from '@/components/Button'
import { Input, Select } from '@/components/Field'
import { Card, CardHeader, DataTable, EmptyState, PageHeader, Tabs } from '@/components/PageBits'
import { Stat } from '@/components/SearchBox'
import { useDemoStore } from '@/store/useDemoStore'
import { categories } from '@/data/categories'
import { categorySales, inRange, liveSales, topProducts } from '@/utils/analytics'
import { downloadCSV } from '@/utils/csv'
import { formatBDT, formatNumber } from '@/utils/currency'
import { dayKey, formatDate, isoDaysFromNow, monthKey, monthLabel, shortDay } from '@/utils/date'
import { isExpired } from '@/utils/inventory'

const GREEN = '#176B50', AMBER = '#E8A23A', SLATE = '#B5BDB8'
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0)
const compact = (n) => (Math.abs(n) >= 1000 ? `${Math.round(n / 100) / 10}k` : n)
const axis = { tick: { fontSize: 11, fill: '#737C76' }, axisLine: false, tickLine: false }
const tip = { contentStyle: { borderRadius: 8, border: '1px solid #E8ECE8', fontSize: 12 }, formatter: (v) => formatBDT(v) }

function weekStart(key) {
  const d = new Date(`${key}T00:00:00`)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d)
}
const bucket = (iso, group) => {
  const k = dayKey(iso)
  return group === 'monthly' ? monthKey(k) : group === 'weekly' ? weekStart(k) : k
}
const bucketLabel = (k, group) => (group === 'monthly' ? `${monthLabel(k)} ${k.slice(2, 4)}` : group === 'weekly' ? `Wk ${shortDay(`${k}T00:00:00`)}` : shortDay(`${k}T00:00:00`))

const PRESETS = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']]

export default function Reports() {
  const { sales, purchases, expenses, products, batches } = useDemoStore()
  const [preset, setPreset] = useState('30')
  const [from, setFrom] = useState(isoDaysFromNow(-29))
  const [to, setTo] = useState(isoDaysFromNow(0))
  const [group, setGroup] = useState('daily')
  const [tab, setTab] = useState('sales')

  const choose = (v) => {
    setPreset(v)
    if (v === 'all') { setFrom(''); setTo('') } else { setFrom(isoDaysFromNow(-(Number(v) - 1))); setTo(isoDaysFromNow(0)) }
  }

  const fSales = useMemo(() => sales.filter((s) => inRange(s.createdAt, from, to)), [sales, from, to])
  const live = useMemo(() => liveSales(fSales), [fSales])
  const fPurch = useMemo(() => purchases.filter((p) => inRange(p.date, from, to)), [purchases, from, to])
  const fExp = useMemo(() => expenses.filter((e) => inRange(e.date, from, to)), [expenses, from, to])

  const revenue = sum(live, (s) => s.total)
  const cogs = sum(live, (s) => s.cogs)
  const gross = revenue - cogs
  const spent = sum(fExp, (e) => e.amount)
  const bought = sum(fPurch, (p) => p.total)
  const net = gross - spent
  const margin = revenue ? Math.round((gross / revenue) * 100) : 0

  const series = useMemo(() => {
    const m = {}
    const get = (k) => (m[k] ||= { key: k, label: bucketLabel(k, group), sales: 0, cogs: 0, purchases: 0, expenses: 0 })
    live.forEach((s) => { const r = get(bucket(s.createdAt, group)); r.sales += s.total; r.cogs += s.cogs })
    fPurch.forEach((p) => { get(bucket(p.date, group)).purchases += p.total })
    fExp.forEach((e) => { get(bucket(e.date, group)).expenses += e.amount })
    return Object.values(m).sort((a, b) => a.key.localeCompare(b.key)).map((r) => ({ ...r, profit: r.sales - r.cogs, net: r.sales - r.cogs - r.expenses }))
  }, [live, fPurch, fExp, group])

  const top = useMemo(() => topProducts(fSales, 10), [fSales])
  const cats = useMemo(() => categorySales(fSales, products, categories), [fSales, products])
  const valuation = useMemo(() => {
    const byProduct = Object.fromEntries(products.map((p) => [p.id, p.category]))
    return categories.map((c) => {
      const bs = batches.filter((b) => byProduct[b.productId] === c.slug && !isExpired(b))
      return { id: c.slug, name: c.name, units: sum(bs, (b) => b.qty), cost: sum(bs, (b) => b.qty * b.purchasePrice), retail: sum(bs, (b) => b.qty * b.sellingPrice) }
    }).filter((r) => r.units > 0)
  }, [products, batches, categories])

  const totalsRow = { units: sum(valuation, (r) => r.units), cost: sum(valuation, (r) => r.cost), retail: sum(valuation, (r) => r.retail) }
  const rangeText = from || to ? `${from ? formatDate(from) : 'start'} to ${to ? formatDate(to) : 'today'}` : 'all time'

  const exportCsv = () => {
    const name = `report-${tab}.csv`
    if (tab === 'sales' || tab === 'profit') downloadCSV(name, [['Period', 'Sales', 'Cost of goods', 'Gross profit', 'Purchases', 'Expenses', 'Net profit (estimate)'], ...series.map((r) => [r.label, r.sales, r.cogs, r.profit, r.purchases, r.expenses, r.net])])
    else if (tab === 'purchases') downloadCSV(name, [['Invoice', 'Date', 'Total', 'Paid', 'Status'], ...fPurch.map((p) => [p.invoiceNo, p.date, p.total, p.paid, p.paymentStatus])])
    else if (tab === 'expenses') downloadCSV(name, [['Date', 'Category', 'Description', 'Method', 'Amount'], ...fExp.map((e) => [e.date, e.category, e.description, e.method, e.amount])])
    else if (tab === 'products') downloadCSV(name, [['Product', 'Units sold', 'Revenue', 'Cost of goods', 'Gross profit'], ...top.map((t) => [t.name, t.qty, t.revenue, t.cost, t.revenue - t.cost])])
    else downloadCSV(name, [['Category', 'Units', 'Value at cost', 'Value at selling price'], ...valuation.map((r) => [r.name, r.units, r.cost, r.retail])])
    toast.success('Report exported')
  }

  const none = <EmptyState title="No data in this range" text="Try a wider date range." />

  return (
    <div className="space-y-4">
      <PageHeader title="Reports" subtitle={`Showing ${rangeText}`} actions={<Button variant="outline" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>} />
      <p className="flex items-start gap-2 rounded-md bg-mint p-2.5 text-xs text-primary-dark"><Info className="mt-0.5 h-4 w-4 shrink-0" />Estimates based on sample data. Gross profit uses the real purchase cost of the batches each sale was taken from (FEFO). Refunded sales are excluded.</p>

      <Card className="p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <Select aria-label="Date range" value={preset} onChange={(e) => choose(e.target.value)}>{PRESETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}<option value="custom">Custom range</option></Select>
          <label className="text-xs font-semibold text-muted-foreground">From<Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPreset('custom') }} className="mt-0.5" /></label>
          <label className="text-xs font-semibold text-muted-foreground">To<Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPreset('custom') }} className="mt-0.5" /></label>
          <label className="text-xs font-semibold text-muted-foreground">Group by<Select value={group} onChange={(e) => setGroup(e.target.value)} className="mt-0.5"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></Select></label>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Revenue" value={formatBDT(revenue)} hint={`${live.length} sales`} />
        <Stat label="Cost of goods" value={formatBDT(cogs)} />
        <Stat label="Gross profit" value={formatBDT(gross)} hint={`${margin}% margin`} />
        <Stat label="Purchases" value={formatBDT(bought)} hint={`${fPurch.length} invoices`} />
        <Stat label="Expenses" value={formatBDT(spent)} />
        <Stat label="Net profit (est.)" value={formatBDT(net)} tone={net < 0 ? 'warn' : undefined} />
      </div>

      <Tabs value={tab} onChange={setTab} items={[['sales', 'Sales'], ['purchases', 'Purchases'], ['expenses', 'Expenses'], ['profit', 'Profit'], ['products', 'Products & categories'], ['valuation', 'Inventory valuation']]} />

      {(tab === 'sales' || tab === 'profit') && (
        <>
          <Card>
            <CardHeader title={tab === 'sales' ? 'Sales over time' : 'Gross vs net profit'} subtitle={`${group[0].toUpperCase()}${group.slice(1)}`} />
            <div className="h-72 px-2 pb-3 pt-4">
              {series.length === 0 ? none : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ left: -12, right: 8 }}>
                    <CartesianGrid stroke="#EEF1EE" vertical={false} />
                    <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={20} />
                    <YAxis {...axis} tickFormatter={compact} />
                    <Tooltip {...tip} cursor={{ fill: '#F2F6F3' }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    {tab === 'sales' ? <Bar dataKey="sales" name="Sales" fill={GREEN} radius={[4, 4, 0, 0]} /> : <><Bar dataKey="profit" name="Gross profit" fill={GREEN} radius={[4, 4, 0, 0]} /><Bar dataKey="net" name="Net (after expenses)" fill={AMBER} radius={[4, 4, 0, 0]} /></>}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
          <Card>
            <DataTable rows={series} rowKey={(r) => r.key} empty={none} columns={[
              { key: 'l', label: 'Period', render: (r) => <span className="font-semibold">{r.label}</span> },
              { key: 's', label: 'Sales', align: 'right', render: (r) => formatBDT(r.sales) },
              { key: 'c', label: 'Cost of goods', align: 'right', render: (r) => formatBDT(r.cogs) },
              { key: 'g', label: 'Gross profit', align: 'right', render: (r) => <span className="font-semibold">{formatBDT(r.profit)}</span> },
              { key: 'p', label: 'Purchases', align: 'right', render: (r) => formatBDT(r.purchases) },
              { key: 'e', label: 'Expenses', align: 'right', render: (r) => formatBDT(r.expenses) },
              { key: 'n', label: 'Net (est.)', align: 'right', render: (r) => <span className={r.net < 0 ? 'font-bold text-destructive' : 'font-bold text-primary-dark'}>{formatBDT(r.net)}</span> },
            ]} />
          </Card>
        </>
      )}

      {tab === 'purchases' && (
        <Card>
          <DataTable rows={[...fPurch].sort((a, b) => b.date.localeCompare(a.date))} empty={none} columns={[
            { key: 'i', label: 'Invoice', render: (p) => <span className="font-bold">{p.invoiceNo}</span> },
            { key: 'd', label: 'Date', render: (p) => formatDate(p.date) },
            { key: 'n', label: 'Items', align: 'right', render: (p) => p.items.length || '—' },
            { key: 't', label: 'Total', align: 'right', render: (p) => formatBDT(p.total) },
            { key: 'p', label: 'Paid', align: 'right', render: (p) => formatBDT(p.paid) },
            { key: 'o', label: 'Due', align: 'right', render: (p) => formatBDT(p.total - p.paid) },
          ]} />
          {fPurch.length > 0 && <p className="border-t border-border p-3 text-right text-sm font-bold">Total purchases: {formatBDT(bought)}</p>}
        </Card>
      )}

      {tab === 'expenses' && (
        <Card>
          <DataTable rows={[...fExp].sort((a, b) => b.date.localeCompare(a.date))} empty={none} columns={[
            { key: 'd', label: 'Date', render: (e) => formatDate(e.date) },
            { key: 'c', label: 'Category', render: (e) => <span className="font-bold">{e.category}</span> },
            { key: 'x', label: 'Description', render: (e) => <span className="text-muted-foreground">{e.description}</span> },
            { key: 'a', label: 'Amount', align: 'right', render: (e) => formatBDT(e.amount) },
          ]} />
          {fExp.length > 0 && <p className="border-t border-border p-3 text-right text-sm font-bold">Total expenses: {formatBDT(spent)}</p>}
        </Card>
      )}

      {tab === 'products' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Best-selling products" subtitle="By revenue" />
            <DataTable rows={top} rowKey={(r) => r.productId} empty={none} columns={[
              { key: 'n', label: 'Product', render: (r) => <span className="font-semibold">{r.name}</span> },
              { key: 'q', label: 'Units', align: 'right', render: (r) => r.qty },
              { key: 'r', label: 'Revenue', align: 'right', render: (r) => formatBDT(r.revenue) },
              { key: 'p', label: 'Gross profit', align: 'right', render: (r) => formatBDT(r.revenue - r.cost) },
            ]} />
          </Card>
          <Card>
            <CardHeader title="Category-wise sales" />
            <div className="h-80 px-2 pb-3 pt-4">
              {cats.length === 0 ? none : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cats.slice(0, 8)} layout="vertical" margin={{ left: 8, right: 12 }}>
                    <CartesianGrid stroke="#EEF1EE" horizontal={false} />
                    <XAxis type="number" {...axis} tickFormatter={compact} />
                    <YAxis type="category" dataKey="name" width={118} {...axis} />
                    <Tooltip {...tip} cursor={{ fill: '#F2F6F3' }} />
                    <Bar dataKey="value" name="Sales" fill={GREEN} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>
      )}

      {tab === 'valuation' && (
        <Card>
          <CardHeader title="Inventory valuation" subtitle="Sellable (non-expired) batches only. Not affected by the date range." />
          <DataTable rows={valuation} empty={none} columns={[
            { key: 'n', label: 'Category', render: (r) => <span className="font-semibold">{r.name}</span> },
            { key: 'u', label: 'Units', align: 'right', render: (r) => formatNumber(r.units) },
            { key: 'c', label: 'Value at cost', align: 'right', render: (r) => formatBDT(r.cost) },
            { key: 'r', label: 'Value at selling price', align: 'right', render: (r) => formatBDT(r.retail) },
            { key: 'm', label: 'Potential margin', align: 'right', render: (r) => formatBDT(r.retail - r.cost) },
          ]} />
          <div className="flex flex-wrap justify-end gap-x-6 gap-y-1 border-t border-border p-3 text-sm font-bold">
            <span>Units: {formatNumber(totalsRow.units)}</span><span>Cost: {formatBDT(totalsRow.cost)}</span><span>Selling value: {formatBDT(totalsRow.retail)}</span>
          </div>
        </Card>
      )}
    </div>
  )
}
