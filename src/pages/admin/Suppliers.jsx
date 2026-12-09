import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Plus, Pencil, Truck, Phone, Mail, MapPin } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input } from '@/components/Field'
import { Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader } from '@/components/PageBits'
import SearchBox, { Stat } from '@/components/SearchBox'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { formatBDT } from '@/utils/currency'
import { formatDate, formatDateTime } from '@/utils/date'

const schema = z.object({
  company: z.string().trim().min(2, 'Enter the company name'),
  contact: z.string().trim().min(2, 'Enter a contact person'),
  phone: z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  address: z.string().trim().min(5, 'Enter the address'),
})

function SupplierForm({ initial, onDone }) {
  const saveSupplier = useDemoStore((s) => s.saveSupplier)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { company: initial?.company || '', contact: initial?.contact || '', phone: initial?.phone || '', email: initial?.email || '', address: initial?.address || '' },
  })
  return (
    <form id="supplier-form" noValidate className="space-y-3" onSubmit={handleSubmit((d) => { saveSupplier({ ...initial, ...d }); toast.success(initial ? 'Supplier updated' : 'Supplier added'); onDone() })}>
      <Field label="Company name" required error={errors.company?.message} htmlFor="sp-company"><Input id="sp-company" invalid={!!errors.company} {...register('company')} /></Field>
      <Field label="Contact person" required error={errors.contact?.message} htmlFor="sp-contact"><Input id="sp-contact" invalid={!!errors.contact} {...register('contact')} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Phone number" required error={errors.phone?.message} htmlFor="sp-phone"><Input id="sp-phone" type="tel" inputMode="tel" placeholder="+880 1XXX-XXXXXX" invalid={!!errors.phone} {...register('phone')} /></Field>
        <Field label="Email" error={errors.email?.message} htmlFor="sp-email"><Input id="sp-email" type="email" invalid={!!errors.email} {...register('email')} /></Field>
      </div>
      <Field label="Address" required error={errors.address?.message} htmlFor="sp-address"><Input id="sp-address" invalid={!!errors.address} {...register('address')} /></Field>
    </form>
  )
}

function Detail({ id, onEdit }) {
  const { suppliers, purchases, products, recordSupplierPayment } = useDemoStore()
  const s = suppliers.find((x) => x.id === id)
  if (!s) return null
  const mine = purchases.filter((p) => p.supplierId === id).sort((a, b) => b.date.localeCompare(a.date))
  const due = mine.reduce((t, p) => t + (p.total - p.paid), 0)
  const payments = mine
    .flatMap((p) => (p.payments || (p.paid > 0 ? [{ id: `${p.id}-base`, date: p.date, amount: p.paid, method: 'Recorded at purchase' }] : [])).map((h) => ({ ...h, invoiceNo: p.invoiceNo })))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const name = (pid) => { const p = products.find((x) => x.id === pid); return p ? `${p.brand} ${p.strength}` : 'Removed product' }
  return (
    <div className="space-y-4 text-sm">
      <ul className="space-y-1.5 rounded-lg border border-border p-3">
        <li className="font-bold">{s.contact}</li>
        <li className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />{s.phone}</li>
        {s.email && <li className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" />{s.email}</li>}
        <li className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" />{s.address}</li>
      </ul>
      <div className="grid grid-cols-2 gap-2.5">
        <Stat label="Total purchased" value={formatBDT(mine.reduce((t, p) => t + p.total, 0))} hint={`${mine.length} invoices`} />
        <Stat label="Outstanding balance" value={formatBDT(due)} tone={due ? 'warn' : undefined} />
      </div>
      <div>
        <h3 className="mb-1.5 font-bold">Purchase history</h3>
        {mine.length === 0 ? <p className="text-muted-foreground">No purchases from this supplier yet.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {mine.map((p) => (
              <li key={p.id} className="px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span><span className="font-semibold">{p.invoiceNo}</span><span className="block text-xs text-muted-foreground">{formatDate(p.date)}{p.items.length ? ` · ${p.items.map((i) => name(i.productId)).slice(0, 2).join(', ')}${p.items.length > 2 ? '…' : ''}` : ' · archived'}</span></span>
                  <span className="text-right"><span className="block font-bold">{formatBDT(p.total)}</span><StatusBadge status={p.paymentStatus} /></span>
                </div>
                {p.total - p.paid > 0 && (
                  <div className="mt-2 flex items-center justify-between rounded-md bg-warning/10 px-2.5 py-1.5">
                    <span className="text-xs">Due {formatBDT(p.total - p.paid)}</span>
                    <Button size="sm" variant="outline" onClick={() => { recordSupplierPayment(p.id, p.total - p.paid); toast.success(`Payment recorded for ${p.invoiceNo}`) }}>Pay in full</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="mb-1.5 font-bold">Payment history</h3>
        {payments.length === 0 ? <p className="text-muted-foreground">No payments recorded.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {payments.map((h) => <li key={h.id} className="flex justify-between gap-2 px-3 py-2"><span>{formatDateTime(h.date)}<span className="block text-xs text-muted-foreground">{h.invoiceNo} · {h.method}</span></span><span className="font-semibold">{formatBDT(h.amount)}</span></li>)}
          </ul>
        )}
      </div>
      <Button variant="outline" className="w-full" onClick={onEdit}><Pencil className="h-4 w-4" />Edit supplier</Button>
    </div>
  )
}

export default function Suppliers() {
  const [sp, setSp] = useSearchParams()
  const { suppliers, purchases } = useDemoStore()
  const [q, setQ] = useState(sp.get('q') || '')
  const [edit, setEdit] = useState(null)
  const [view, setView] = useState(null)
  useEffect(() => { if (sp.get('new')) { setEdit({}); setSp({}, { replace: true }) } }, [sp, setSp])

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return suppliers
      .filter((s) => !t || `${s.company} ${s.contact} ${s.phone} ${s.address}`.toLowerCase().includes(t))
      .map((s) => {
        const mine = purchases.filter((p) => p.supplierId === s.id)
        return { ...s, count: mine.length, total: mine.reduce((t2, p) => t2 + p.total, 0), due: mine.reduce((t2, p) => t2 + (p.total - p.paid), 0) }
      })
      .sort((a, b) => a.company.localeCompare(b.company))
  }, [suppliers, purchases, q])

  const totalDue = rows.reduce((t, r) => t + r.due, 0)

  return (
    <div className="space-y-4">
      <PageHeader title="Suppliers" subtitle="Companies you buy stock from." actions={<Button onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add supplier</Button>} />
      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="Suppliers" value={suppliers.length} />
        <Stat label="Invoices" value={purchases.length} />
        <Stat label="Total outstanding" value={formatBDT(totalDue)} tone={totalDue ? 'warn' : undefined} />
      </div>
      <SearchBox value={q} onChange={setQ} placeholder="Search by company, contact, phone…" label="Search suppliers" className="sm:max-w-sm" />
      <Card>
        <DataTable rows={rows} onRowClick={(r) => setView(r.id)} empty={<EmptyState icon={Truck} title="No suppliers match" />} columns={[
          { key: 'c', label: 'Company', render: (r) => <span><span className="block font-bold">{r.company}</span><span className="block text-xs text-muted-foreground">{r.contact}</span></span> },
          { key: 'p', label: 'Phone', render: (r) => r.phone },
          { key: 'a', label: 'Address', render: (r) => <span className="text-muted-foreground">{r.address}</span> },
          { key: 'n', label: 'Invoices', align: 'right', render: (r) => r.count },
          { key: 't', label: 'Purchased', align: 'right', render: (r) => formatBDT(r.total) },
          { key: 'd', label: 'Outstanding', align: 'right', render: (r) => <span className={r.due ? 'font-bold text-[#a8650a]' : 'text-muted-foreground'}>{formatBDT(r.due)}</span> },
        ]} />
      </Card>

      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} variant="drawer" title={edit?.id ? 'Edit supplier' : 'Add supplier'} footer={<Button type="submit" form="supplier-form" size="lg" className="w-full">{edit?.id ? 'Save changes' : 'Add supplier'}</Button>}>
        {edit && <SupplierForm key={edit.id || 'new'} initial={edit.id ? edit : null} onDone={() => setEdit(null)} />}
      </Modal>
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} variant="drawer" wide title={suppliers.find((s) => s.id === view)?.company || 'Supplier'} description="Contact details, purchases and payments">
        {view && <Detail id={view} onEdit={() => { setEdit(suppliers.find((s) => s.id === view)); setView(null) }} />}
      </Modal>
    </div>
  )
}
