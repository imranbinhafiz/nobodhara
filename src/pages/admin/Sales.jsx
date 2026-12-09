import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Download, Printer, Receipt as ReceiptIcon, Undo2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { Select, Input } from '@/components/Field'
import { ConfirmDialog, Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader } from '@/components/PageBits'
import Receipt from '@/components/Receipt'
import SearchBox, { Stat } from '@/components/SearchBox'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { inRange, liveSales } from '@/utils/analytics'
import { downloadCSV } from '@/utils/csv'
import { formatBDT } from '@/utils/currency'
import { formatDateTime } from '@/utils/date'

function Detail({ id, onReceipt }) {
  const { sales, customers, products, refundSale, collectDue } = useDemoStore()
  const [confirm, setConfirm] = useState(false)
  const sale = sales.find((x) => x.id === id)
  if (!sale) return null
  const c = customers.find((x) => x.id === sale.customerId)
  const lineName = (l) => l.name || products.find((p) => p.id === l.productId)?.brand || 'Product'
  const profit = sale.total - sale.cogs
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-base font-extrabold">{sale.invoiceNo}</p><p className="text-muted-foreground">{formatDateTime(sale.createdAt)} · {sale.channel === 'pos' ? 'Point of sale' : 'Online order'}</p></div>
        <div className="flex gap-1.5">{sale.refunded && <StatusBadge status="refunded" />}<StatusBadge status={sale.paymentStatus} /></div>
      </div>
      {sale.archived && <p className="rounded-md bg-muted p-2.5 text-xs text-muted-foreground">Archived sample record from an earlier month. It counts in reports but cannot be refunded here.</p>}

      <div className="rounded-lg border border-border p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</p>
        <p className="font-bold">{c?.name || 'Walk-in customer'}</p>
        {c && <p className="text-muted-foreground">{c.phone} · {c.area}</p>}
      </div>

      <ul className="divide-y divide-border rounded-lg border border-border">
        {sale.lines.map((l, i) => (
          <li key={i} className="px-3 py-2.5">
            <div className="flex justify-between gap-3"><span className="font-semibold">{lineName(l)}</span><span className="font-bold">{formatBDT(l.qty * l.unitPrice)}</span></div>
            <p className="text-xs text-muted-foreground">{l.qty} × {formatBDT(l.unitPrice)}</p>
            {l.allocations?.length > 0 && <p className="text-xs text-muted-foreground">Batches (earliest expiry first): {l.allocations.map((a) => `${a.batchNo} × ${a.qty}`).join(', ')}</p>}
          </li>
        ))}
      </ul>

      <dl className="space-y-1">
        <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatBDT(sale.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd>− {formatBDT(sale.discount || 0)}</dd></div>
        <div className="flex justify-between text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold text-primary-dark">{formatBDT(sale.total)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Payment method</dt><dd>{sale.payment}</dd></div>
        <div className="flex justify-between border-t border-border pt-1"><dt className="text-muted-foreground">Cost of goods (batch cost)</dt><dd>{formatBDT(sale.cogs)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Gross profit (estimate)</dt><dd className="font-semibold">{formatBDT(profit)}</dd></div>
      </dl>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onReceipt}><ReceiptIcon className="h-4 w-4" />Receipt</Button>
        {sale.paymentStatus === 'unpaid' && !sale.refunded && <Button onClick={() => { collectDue(sale.id); toast.success('Payment collected') }}>Collect payment</Button>}
        {!sale.refunded && !sale.archived && <Button variant="outline" className="text-destructive" onClick={() => setConfirm(true)}><Undo2 className="h-4 w-4" />Refund / return</Button>}
      </div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} danger title="Refund this sale?" confirmLabel="Refund" message="The sold units return to the same batches they were taken from and a return movement is recorded. Revenue and profit reports will exclude this sale."
        onConfirm={() => { refundSale(sale.id); toast.success('Sale refunded and stock returned') }} />
    </div>
  )
}

export default function Sales() {
  const { sales, customers, settings } = useDemoStore()
  const [q, setQ] = useState('')
  const [channel, setChannel] = useState('')
  const [pay, setPay] = useState('')
  const [refund, setRefund] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [view, setView] = useState(null)
  const [receipt, setReceipt] = useState(null)

  const cust = (id) => customers.find((c) => c.id === id)
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return [...sales]
      .filter((s) => (!t || `${s.invoiceNo} ${cust(s.customerId)?.name || 'walk-in'}`.toLowerCase().includes(t))
        && (!channel || s.channel === channel) && (!pay || s.paymentStatus === pay)
        && (!refund || (refund === 'refunded' ? s.refunded : !s.refunded)) && inRange(s.createdAt, from, to))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [sales, customers, q, channel, pay, refund, from, to])

  const live = liveSales(rows)
  const revenue = live.reduce((t, s) => t + s.total, 0)
  const due = live.filter((s) => s.paymentStatus === 'unpaid').reduce((t, s) => t + s.total, 0)
  const exportCsv = () => {
    downloadCSV('sales.csv', [['Invoice', 'Date', 'Channel', 'Customer', 'Payment method', 'Payment status', 'Refunded', 'Subtotal', 'Discount', 'Total', 'Cost of goods'],
      ...rows.map((s) => [s.invoiceNo, formatDateTime(s.createdAt), s.channel, cust(s.customerId)?.name || 'Walk-in', s.payment, s.paymentStatus, s.refunded ? 'Yes' : 'No', s.subtotal, s.discount || 0, s.total, s.cogs])])
    toast.success('Sales exported')
  }
  const reset = () => { setQ(''); setChannel(''); setPay(''); setRefund(''); setFrom(''); setTo('') }
  const rs = receipt && sales.find((s) => s.id === receipt)

  return (
    <div className="space-y-4">
      <PageHeader title="Sales" subtitle="Every POS and delivered online sale. Refunds return stock to its batches." actions={<Button variant="outline" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>} />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <Stat label="Invoices (filtered)" value={rows.length} />
        <Stat label="Revenue" value={formatBDT(revenue)} hint="Excludes refunds" />
        <Stat label="Customer dues" value={formatBDT(due)} tone={due ? 'warn' : undefined} />
        <Stat label="Refunded" value={rows.filter((s) => s.refunded).length} />
      </div>
      <Card className="p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <SearchBox value={q} onChange={setQ} placeholder="Invoice or customer…" label="Search sales" className="lg:col-span-2" />
          <Select aria-label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)}><option value="">All channels</option><option value="pos">POS</option><option value="online">Online</option></Select>
          <Select aria-label="Payment status" value={pay} onChange={(e) => setPay(e.target.value)}><option value="">Any payment</option><option value="paid">Paid</option><option value="unpaid">Unpaid (due)</option></Select>
          <Select aria-label="Refund status" value={refund} onChange={(e) => setRefund(e.target.value)}><option value="">Refunds: any</option><option value="refunded">Refunded</option><option value="none">Not refunded</option></Select>
          <Button variant="ghost" onClick={reset}>Clear</Button>
          <label className="text-xs font-semibold text-muted-foreground">From<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-0.5" /></label>
          <label className="text-xs font-semibold text-muted-foreground">To<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-0.5" /></label>
        </div>
      </Card>
      <Card>
        <DataTable rows={rows.slice(0, 100)} onRowClick={(s) => setView(s.id)} empty={<EmptyState icon={ReceiptIcon} title="No sales match" text="Try clearing a filter." action={<Button variant="soft" onClick={reset}>Clear filters</Button>} />} columns={[
          { key: 'i', label: 'Invoice', render: (s) => <span className="font-bold">{s.invoiceNo}{s.archived && <span className="ml-1.5 text-[10px] font-semibold text-muted-foreground">archived</span>}</span> },
          { key: 'd', label: 'Date', render: (s) => <span className="text-xs">{formatDateTime(s.createdAt)}</span> },
          { key: 'c', label: 'Customer', render: (s) => cust(s.customerId)?.name || <span className="text-muted-foreground">Walk-in</span> },
          { key: 'ch', label: 'Channel', render: (s) => (s.channel === 'pos' ? 'POS' : 'Online') },
          { key: 'm', label: 'Method', render: (s) => s.payment },
          { key: 't', label: 'Total', align: 'right', render: (s) => <span className={s.refunded ? 'text-muted-foreground line-through' : 'font-semibold'}>{formatBDT(s.total)}</span> },
          { key: 'p', label: 'Status', render: (s) => <div className="flex gap-1"><StatusBadge status={s.paymentStatus} />{s.refunded && <StatusBadge status="refunded" />}</div> },
        ]} />
        {rows.length > 100 && <p className="border-t border-border p-3 text-center text-xs text-muted-foreground">Showing the latest 100 of {rows.length}. Narrow the filters or export CSV for all.</p>}
      </Card>

      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} variant="drawer" title="Invoice details">
        {view && <Detail id={view} onReceipt={() => setReceipt(view)} />}
      </Modal>
      <Modal open={!!rs} onOpenChange={(o) => !o && setReceipt(null)} title="Receipt preview" footer={<Button size="lg" className="w-full" onClick={() => window.print()}><Printer className="h-4 w-4" />Print receipt</Button>}>
        {rs && <Receipt sale={rs} settings={settings} customer={cust(rs.customerId)} />}
      </Modal>
    </div>
  )
}
