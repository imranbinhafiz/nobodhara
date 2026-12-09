import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { CreditCard } from 'lucide-react'
import { Button } from '@/components/Button'
import { Card, CardHeader, DataTable, EmptyState, PageHeader, Tabs } from '@/components/PageBits'
import { Stat } from '@/components/SearchBox'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { liveSales } from '@/utils/analytics'
import { formatBDT } from '@/utils/currency'
import { formatDate, formatDateTime } from '@/utils/date'

const bars = (rows) => {
  const max = Math.max(1, ...rows.map((r) => r.v))
  return (
    <ul className="space-y-2.5 p-4">
      {rows.map(({ k, v }) => (
        <li key={k}>
          <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{k}</span><span>{formatBDT(v)}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (v / max) * 100)}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export default function Payments() {
  const { sales, purchases, expenses, customers, suppliers, collectDue, recordSupplierPayment } = useDemoStore()
  const [tab, setTab] = useState('overview')

  const live = useMemo(() => liveSales(sales), [sales])
  const unpaid = live.filter((s) => s.paymentStatus === 'unpaid').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const collected = live.filter((s) => s.paymentStatus === 'paid').reduce((t, s) => t + s.total, 0)
  const receivable = unpaid.reduce((t, s) => t + s.total, 0)
  const paidOut = purchases.reduce((t, p) => t + p.paid, 0)
  const payableRows = purchases.filter((p) => p.total - p.paid > 0).sort((a, b) => a.date.localeCompare(b.date))
  const payable = payableRows.reduce((t, p) => t + (p.total - p.paid), 0)
  const spent = expenses.reduce((t, e) => t + e.amount, 0)

  const methods = useMemo(() => {
    const acc = {}
    live.filter((s) => s.paymentStatus === 'paid').forEach((s) => { acc[s.payment] = (acc[s.payment] || 0) + s.total })
    return Object.entries(acc).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v)
  }, [live])
  const spendMethods = useMemo(() => {
    const acc = {}
    expenses.forEach((e) => { acc[e.method] = (acc[e.method] || 0) + e.amount })
    return Object.entries(acc).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v)
  }, [expenses])

  const cust = (id) => customers.find((c) => c.id === id)?.name || 'Walk-in'
  const sup = (id) => suppliers.find((s) => s.id === id)?.company || '—'

  return (
    <div className="space-y-4">
      <PageHeader title="Payments" subtitle="Money collected from customers and owed to suppliers. Demo figures, calculated from your records." />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <Stat label="Collected from sales" value={formatBDT(collected)} />
        <Stat label="Customer dues (receivable)" value={formatBDT(receivable)} tone={receivable ? 'warn' : undefined} hint={`${unpaid.length} invoices`} />
        <Stat label="Paid to suppliers" value={formatBDT(paidOut)} />
        <Stat label="Owed to suppliers (payable)" value={formatBDT(payable)} tone={payable ? 'warn' : undefined} hint={`${payableRows.length} invoices`} />
      </div>
      <Tabs value={tab} onChange={setTab} items={[['overview', 'Overview'], ['receivable', 'Customer dues', unpaid.length], ['payable', 'Supplier dues', payableRows.length]]} />

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card><CardHeader title="Money in by method" subtitle="Paid sales" />{methods.length ? bars(methods) : <p className="p-4 text-sm text-muted-foreground">No paid sales yet.</p>}</Card>
          <Card><CardHeader title="Money out: expenses by method" subtitle={`Total ${formatBDT(spent)}`} />{spendMethods.length ? bars(spendMethods) : <p className="p-4 text-sm text-muted-foreground">No expenses yet.</p>}</Card>
        </div>
      )}

      {tab === 'receivable' && (
        <Card>
          <DataTable rows={unpaid} empty={<EmptyState icon={CreditCard} title="No customer dues" text="Sales made with 'Pay later' in the POS appear here until collected." />} columns={[
            { key: 'i', label: 'Invoice', render: (s) => <span className="font-bold">{s.invoiceNo}</span> },
            { key: 'c', label: 'Customer', render: (s) => cust(s.customerId) },
            { key: 'd', label: 'Date', render: (s) => <span className="text-xs">{formatDateTime(s.createdAt)}</span> },
            { key: 't', label: 'Due', align: 'right', render: (s) => <span className="font-bold text-[#a8650a]">{formatBDT(s.total)}</span> },
            { key: 'a', label: '', align: 'right', render: (s) => <Button size="sm" onClick={() => { collectDue(s.id); toast.success(`Collected ${formatBDT(s.total)} for ${s.invoiceNo}`) }}>Collect</Button> },
          ]} />
        </Card>
      )}

      {tab === 'payable' && (
        <Card>
          <DataTable rows={payableRows} empty={<EmptyState icon={CreditCard} title="Nothing owed" text="All supplier invoices are paid." />} columns={[
            { key: 'i', label: 'Invoice', render: (p) => <span className="font-bold">{p.invoiceNo}</span> },
            { key: 's', label: 'Supplier', render: (p) => sup(p.supplierId) },
            { key: 'd', label: 'Date', render: (p) => formatDate(p.date) },
            { key: 'p', label: 'Status', render: (p) => <StatusBadge status={p.paymentStatus} /> },
            { key: 't', label: 'Due', align: 'right', render: (p) => <span className="font-bold text-[#a8650a]">{formatBDT(p.total - p.paid)}</span> },
            { key: 'a', label: '', align: 'right', render: (p) => <Button size="sm" onClick={() => { recordSupplierPayment(p.id, p.total - p.paid); toast.success(`Paid ${p.invoiceNo} in full`) }}>Pay in full</Button> },
          ]} />
          <p className="border-t border-border p-3 text-xs text-muted-foreground">Need to pay part of an invoice? Open it in <Link to="/admin/purchases" className="font-bold text-primary">Purchases</Link>.</p>
        </Card>
      )}
    </div>
  )
}
