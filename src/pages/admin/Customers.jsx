import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Pencil, Phone, Plus, Mail, MapPin, Users } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input } from '@/components/Field'
import { Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader } from '@/components/PageBits'
import SearchBox, { Stat } from '@/components/SearchBox'
import StatusBadge, { ORDER_LABEL } from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { liveSales } from '@/utils/analytics'
import { formatBDT } from '@/utils/currency'
import { formatDate, formatDateTime } from '@/utils/date'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the customer name'),
  phone: z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  area: z.string().trim().min(2, 'Enter the area'),
  address: z.string().trim().min(4, 'Enter the house and road'),
  city: z.string().trim().min(2, 'Enter the city'),
})

function CustomerForm({ initial, onDone }) {
  const saveCustomer = useDemoStore((s) => s.saveCustomer)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: initial?.name || '', phone: initial?.phone || '', email: initial?.email || '', area: initial?.area || '', address: initial?.address || '', city: initial?.city || 'Dhaka' },
  })
  return (
    <form id="customer-form" noValidate className="space-y-3" onSubmit={handleSubmit((d) => { saveCustomer({ ...initial, ...d }); toast.success(initial ? 'Customer updated' : 'Customer added'); onDone() })}>
      <Field label="Full name" required error={errors.name?.message} htmlFor="cu-name"><Input id="cu-name" invalid={!!errors.name} {...register('name')} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Phone number" required error={errors.phone?.message} htmlFor="cu-phone"><Input id="cu-phone" type="tel" inputMode="tel" placeholder="+880 1XXX-XXXXXX" invalid={!!errors.phone} {...register('phone')} /></Field>
        <Field label="Email" error={errors.email?.message} htmlFor="cu-email"><Input id="cu-email" type="email" invalid={!!errors.email} {...register('email')} /></Field>
      </div>
      <Field label="House and road" required error={errors.address?.message} htmlFor="cu-addr"><Input id="cu-addr" invalid={!!errors.address} {...register('address')} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Area" required error={errors.area?.message} htmlFor="cu-area"><Input id="cu-area" invalid={!!errors.area} {...register('area')} /></Field>
        <Field label="City" required error={errors.city?.message} htmlFor="cu-city"><Input id="cu-city" invalid={!!errors.city} {...register('city')} /></Field>
      </div>
    </form>
  )
}

function Detail({ id, onEdit }) {
  const { customers, sales, orders, collectDue } = useDemoStore()
  const c = customers.find((x) => x.id === id)
  if (!c) return null
  const mySales = sales.filter((s) => s.customerId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const myOrders = orders.filter((o) => o.customerId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const live = liveSales(mySales)
  const spend = live.reduce((t, s) => t + s.total, 0)
  const dues = live.filter((s) => s.paymentStatus === 'unpaid')
  const owed = dues.reduce((t, s) => t + s.total, 0)
  return (
    <div className="space-y-4 text-sm">
      <ul className="space-y-1.5 rounded-lg border border-border p-3">
        <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{c.phone}</li>
        {c.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{c.email}</li>}
        <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" />{c.address}, {c.area}, {c.city}</li>
      </ul>
      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="Total spending" value={formatBDT(spend)} hint="Sample calculation" />
        <Stat label="Invoices" value={mySales.length} />
        <Stat label="Outstanding" value={formatBDT(owed)} tone={owed ? 'warn' : undefined} />
      </div>
      {dues.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-warning/40 bg-warning/5">
          {dues.map((s) => <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2"><span><span className="font-semibold">{s.invoiceNo}</span><span className="block text-xs text-muted-foreground">{formatDate(s.createdAt)} · due {formatBDT(s.total)}</span></span><Button size="sm" variant="outline" onClick={() => { collectDue(s.id); toast.success('Payment collected') }}>Collect</Button></li>)}
        </ul>
      )}
      <div>
        <h3 className="mb-1.5 font-bold">Purchase history</h3>
        {mySales.length === 0 ? <p className="text-muted-foreground">No store purchases yet.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {mySales.slice(0, 8).map((s) => <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2"><span><span className="font-semibold">{s.invoiceNo}</span><span className="block text-xs text-muted-foreground">{formatDateTime(s.createdAt)} · {s.channel === 'pos' ? 'POS' : 'Online'}</span></span><span className="text-right"><span className="block font-semibold">{formatBDT(s.total)}</span>{s.refunded ? <StatusBadge status="refunded" /> : <StatusBadge status={s.paymentStatus} />}</span></li>)}
          </ul>
        )}
      </div>
      <div>
        <h3 className="mb-1.5 font-bold">Online orders</h3>
        {myOrders.length === 0 ? <p className="text-muted-foreground">No online orders yet.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {myOrders.slice(0, 8).map((o) => <li key={o.id} className="flex items-center justify-between gap-2 px-3 py-2"><span><span className="font-semibold">{o.id}</span><span className="block text-xs text-muted-foreground">{formatDate(o.createdAt)} · {formatBDT(o.total)}</span></span><StatusBadge status={o.status} label={ORDER_LABEL[o.status]} /></li>)}
          </ul>
        )}
      </div>
      <Button variant="outline" className="w-full" onClick={onEdit}><Pencil className="h-4 w-4" />Edit customer</Button>
    </div>
  )
}

export default function Customers() {
  const [sp, setSp] = useSearchParams()
  const { customers, sales, orders } = useDemoStore()
  const [q, setQ] = useState(sp.get('q') || '')
  const [edit, setEdit] = useState(null)
  const [view, setView] = useState(null)
  useEffect(() => { if (sp.get('new')) { setEdit({}); setSp({}, { replace: true }) } }, [sp, setSp])

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const live = liveSales(sales)
    return customers
      .filter((c) => !t || `${c.name} ${c.phone} ${c.email} ${c.area}`.toLowerCase().includes(t))
      .map((c) => {
        const mine = live.filter((s) => s.customerId === c.id)
        return { ...c, spend: mine.reduce((t2, s) => t2 + s.total, 0), owed: mine.filter((s) => s.paymentStatus === 'unpaid').reduce((t2, s) => t2 + s.total, 0), orders: orders.filter((o) => o.customerId === c.id).length, visits: mine.length }
      })
      .sort((a, b) => b.spend - a.spend)
  }, [customers, sales, orders, q])
  const owedTotal = rows.reduce((t, r) => t + r.owed, 0)

  return (
    <div className="space-y-4">
      <PageHeader title="Customers" subtitle="Spending is calculated from recorded sales (refunds excluded)." actions={<Button onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add customer</Button>} />
      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="Customers" value={customers.length} />
        <Stat label="Total spending" value={formatBDT(rows.reduce((t, r) => t + r.spend, 0))} />
        <Stat label="Outstanding balances" value={formatBDT(owedTotal)} tone={owedTotal ? 'warn' : undefined} />
      </div>
      <SearchBox value={q} onChange={setQ} placeholder="Search by name, phone, area…" label="Search customers" className="sm:max-w-sm" />
      <Card>
        <DataTable rows={rows} onRowClick={(r) => setView(r.id)} empty={<EmptyState icon={Users} title="No customers match" />} columns={[
          { key: 'n', label: 'Customer', render: (r) => <span><span className="block font-bold">{r.name}</span><span className="block text-xs text-muted-foreground">{r.area}</span></span> },
          { key: 'p', label: 'Phone', render: (r) => r.phone },
          { key: 'v', label: 'Store invoices', align: 'right', render: (r) => r.visits },
          { key: 'o', label: 'Online orders', align: 'right', render: (r) => r.orders },
          { key: 's', label: 'Total spending', align: 'right', render: (r) => <span className="font-semibold">{formatBDT(r.spend)}</span> },
          { key: 'b', label: 'Outstanding', align: 'right', render: (r) => <span className={r.owed ? 'font-bold text-[#a8650a]' : 'text-muted-foreground'}>{formatBDT(r.owed)}</span> },
        ]} />
      </Card>
      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} variant="drawer" title={edit?.id ? 'Edit customer' : 'Add customer'} footer={<Button type="submit" form="customer-form" size="lg" className="w-full">{edit?.id ? 'Save changes' : 'Add customer'}</Button>}>
        {edit && <CustomerForm key={edit.id || 'new'} initial={edit.id ? edit : null} onDone={() => setEdit(null)} />}
      </Modal>
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} variant="drawer" wide title={customers.find((c) => c.id === view)?.name || 'Customer'} description="Contact, purchases and orders">
        {view && <Detail id={view} onEdit={() => { setEdit(customers.find((c) => c.id === view)); setView(null) }} />}
      </Modal>
    </div>
  )
}
