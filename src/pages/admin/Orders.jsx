import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ShoppingBag, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/Button'
import { ConfirmDialog, Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader, Tabs } from '@/components/PageBits'
import SearchBox, { Stat } from '@/components/SearchBox'
import StatusBadge, { ORDER_LABEL } from '@/components/StatusBadge'
import { OrderTrack } from '@/components/Tracks'
import { useDemoStore } from '@/store/useDemoStore'
import { formatBDT } from '@/utils/currency'
import { formatDateTime } from '@/utils/date'

const NEXT = { pending: ['confirmed', 'Confirm order'], confirmed: ['processing', 'Start processing'], processing: ['ready', 'Mark ready for delivery'], ready: ['delivered', 'Mark delivered'] }
const TABS = [['all', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['processing', 'Processing'], ['ready', 'Ready for delivery'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']]

function Detail({ id }) {
  const { orders, customers, prescriptions, updateOrderStatus } = useDemoStore()
  const [ask, setAsk] = useState(null) // 'deliver' | 'cancel'
  const o = orders.find((x) => x.id === id)
  if (!o) return null
  const c = customers.find((x) => x.id === o.customerId)
  const rx = prescriptions.find((r) => r.id === o.prescriptionId)
  const next = NEXT[o.status]
  const move = (status) => {
    const res = updateOrderStatus(o.id, status)
    if (res.error) return toast.error(res.error)
    toast.success(`${o.id} is now ${ORDER_LABEL[status] || status}`)
  }
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-base font-extrabold">{o.id}</p><p className="text-muted-foreground">Placed {formatDateTime(o.createdAt)}</p></div>
        <StatusBadge status={o.status} label={ORDER_LABEL[o.status]} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</p><p className="font-bold">{o.address.name}</p><p className="text-muted-foreground">{o.address.phone}</p>{c && <p className="text-xs text-muted-foreground">Account: {c.name}</p>}</div>
        <div className="rounded-lg border border-border p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Delivery address</p><p>{o.address.address}</p><p className="text-muted-foreground">{o.address.area}, {o.address.city}</p>{o.address.instructions && <p className="mt-1 text-xs text-muted-foreground">Note: {o.address.instructions}</p>}</div>
      </div>

      <ul className="divide-y divide-border rounded-lg border border-border">
        {o.items.map((i) => <li key={i.productId} className="flex justify-between gap-3 px-3 py-2.5"><span>{i.name} <span className="text-muted-foreground">× {i.qty}</span></span><span className="font-semibold">{formatBDT(i.price * i.qty)}</span></li>)}
        <li className="flex justify-between px-3 py-2 text-muted-foreground"><span>Delivery</span><span>{o.delivery ? formatBDT(o.delivery) : 'Free'}</span></li>
        <li className="flex justify-between px-3 py-2.5 text-base"><span className="font-bold">Total</span><span className="font-extrabold text-primary-dark">{formatBDT(o.total)}</span></li>
      </ul>
      <p>Payment: <span className="font-semibold">{o.payment}</span> <span className="text-muted-foreground">(demo, nothing was charged)</span></p>

      {rx && (
        <div className="rounded-lg border border-warning/40 bg-warning/5 p-3">
          <div className="flex items-center justify-between gap-2"><p className="font-bold">Prescription {rx.id}</p><StatusBadge status={rx.status} /></div>
          <p className="mt-1 text-xs text-muted-foreground">File: {rx.fileName}</p>
          <Link to={`/admin/prescriptions?q=${rx.id}`} className="mt-1 inline-block text-xs font-bold text-primary">Open in Prescriptions</Link>
        </div>
      )}

      <div>
        <h3 className="mb-2 font-bold">Order timeline</h3>
        <OrderTrack order={o} />
      </div>

      {next && (
        <div className="space-y-2 border-t border-border pt-3">
          {rx && rx.status !== 'ready' && o.status !== 'delivered' && o.status !== 'cancelled' && (
            <p className="flex gap-2 rounded-md bg-warning/10 p-2.5 text-xs"><ShieldAlert className="h-4 w-4 shrink-0" />This order has a prescription that is not yet marked ready. It cannot move past Pending until the review is finished. Nothing is approved automatically.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {next && <Button onClick={() => (next[0] === 'delivered' ? setAsk('deliver') : move(next[0]))}>{next[1]}</Button>}
            {o.status !== 'delivered' && o.status !== 'cancelled' && <Button variant="outline" className="text-destructive" onClick={() => setAsk('cancel')}>Cancel order</Button>}
          </div>
        </div>
      )}
      <ConfirmDialog open={ask === 'deliver'} onOpenChange={(v) => !v && setAsk(null)} title="Mark as delivered?" confirmLabel="Mark delivered" message="Stock is deducted from the earliest-expiring batches and the sale is added to your sales records and reports."
        onConfirm={() => move('delivered')} />
      <ConfirmDialog open={ask === 'cancel'} onOpenChange={(v) => !v && setAsk(null)} danger title="Cancel this order?" confirmLabel="Cancel order" message="The customer will see this order as cancelled."
        onConfirm={() => move('cancelled')} />
    </div>
  )
}

export default function Orders() {
  const [sp] = useSearchParams()
  const { orders } = useDemoStore()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState(sp.get('q') || '')
  const [view, setView] = useState(null)

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return [...orders]
      .filter((o) => (tab === 'all' || o.status === tab) && (!t || `${o.id} ${o.address.name} ${o.address.phone}`.toLowerCase().includes(t)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [orders, tab, q])
  const count = (s) => orders.filter((o) => o.status === s).length
  const open = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status))

  return (
    <div className="space-y-4">
      <PageHeader title="Online orders" subtitle="Status changes here appear in the customer's order history in this browser." />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <Stat label="All orders" value={orders.length} />
        <Stat label="Open orders" value={open.length} />
        <Stat label="Pending" value={count('pending')} tone={count('pending') ? 'warn' : undefined} />
        <Stat label="Delivered value" value={formatBDT(orders.filter((o) => o.status === 'delivered').reduce((t, o) => t + o.total, 0))} />
      </div>
      <Tabs value={tab} onChange={setTab} items={TABS.map(([v, l]) => [v, l, v === 'all' ? orders.length : count(v)])} />
      <SearchBox value={q} onChange={setQ} placeholder="Order number, customer, phone…" label="Search orders" className="sm:max-w-sm" />
      <Card>
        <DataTable rows={rows} onRowClick={(o) => setView(o.id)} empty={<EmptyState icon={ShoppingBag} title="No orders here" text="Orders placed from the storefront appear in this list." />} columns={[
          { key: 'i', label: 'Order', render: (o) => <span className="font-bold">{o.id}</span> },
          { key: 'd', label: 'Placed', render: (o) => <span className="text-xs">{formatDateTime(o.createdAt)}</span> },
          { key: 'c', label: 'Customer', render: (o) => <span><span className="block font-semibold">{o.address.name}</span><span className="block text-xs text-muted-foreground">{o.address.area}</span></span> },
          { key: 'n', label: 'Items', align: 'right', render: (o) => o.items.reduce((n, i) => n + i.qty, 0) },
          { key: 'p', label: 'Payment', render: (o) => o.payment },
          { key: 'rx', label: 'Rx', render: (o) => (o.prescriptionId ? <span className="text-xs font-bold text-[#8a5a10]">Rx</span> : <span className="text-muted-foreground">—</span>) },
          { key: 't', label: 'Total', align: 'right', render: (o) => <span className="font-semibold">{formatBDT(o.total)}</span> },
          { key: 's', label: 'Status', render: (o) => <StatusBadge status={o.status} label={ORDER_LABEL[o.status]} /> },
        ]} />
      </Card>
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} variant="drawer" wide title="Order details">
        {view && <Detail id={view} />}
      </Modal>
    </div>
  )
}
