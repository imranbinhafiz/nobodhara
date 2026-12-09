import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Plus, Trash2, ClipboardList } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Select } from '@/components/Field'
import { Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader, Tabs } from '@/components/PageBits'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { formatBDT } from '@/utils/currency'
import { formatDate, formatDateTime, isoDaysFromNow } from '@/utils/date'

const itemSchema = z.object({
  productId: z.string().min(1, 'Choose a product'),
  batchNo: z.string().trim().min(2, 'Batch no.'),
  qty: z.coerce.number({ invalid_type_error: 'Qty' }).int('Whole units').positive('Qty > 0'),
  purchasePrice: z.coerce.number({ invalid_type_error: 'Cost' }).positive('Cost > 0'),
  sellingPrice: z.coerce.number({ invalid_type_error: 'Price' }).positive('Price > 0'),
  expiry: z.string().min(1, 'Expiry').refine((v) => v > isoDaysFromNow(0), 'Must be in the future'),
})
const schema = z.object({
  supplierId: z.string().min(1, 'Choose a supplier'),
  invoiceNo: z.string().trim().min(3, 'Enter the invoice number'),
  date: z.string().min(1, 'Enter the date'),
  discount: z.coerce.number().min(0, 'Cannot be negative'),
  paymentStatus: z.enum(['paid', 'partial', 'unpaid']),
  items: z.array(itemSchema).min(1, 'Add at least one product'),
})
const blank = { productId: '', batchNo: '', qty: '', purchasePrice: '', sellingPrice: '', expiry: '' }

function NewPurchase({ onDone }) {
  const { products, suppliers, purchases, addPurchase } = useDemoStore()
  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { supplierId: '', invoiceNo: `SI-${7100 + purchases.length}`, date: isoDaysFromNow(0), discount: 0, paymentStatus: 'unpaid', items: [blank] },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const items = watch('items'), discount = Number(watch('discount')) || 0
  const gross = items.reduce((t, i) => t + (Number(i.qty) || 0) * (Number(i.purchasePrice) || 0), 0)
  const total = Math.max(0, gross - discount)
  const sorted = useMemo(() => [...products].sort((a, b) => a.brand.localeCompare(b.brand)), [products])

  return (
    <form id="purchase-form" noValidate className="space-y-4" onSubmit={handleSubmit((d) => {
      addPurchase(d)
      toast.success('Purchase recorded. Inventory and stock movements updated.')
      onDone()
    })}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Supplier" required error={errors.supplierId?.message} htmlFor="pu-sup"><Select id="pu-sup" invalid={!!errors.supplierId} {...register('supplierId')}><option value="">Choose…</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.company}</option>)}</Select></Field>
        <Field label="Invoice number" required error={errors.invoiceNo?.message} htmlFor="pu-inv"><Input id="pu-inv" invalid={!!errors.invoiceNo} {...register('invoiceNo')} /></Field>
        <Field label="Purchase date" required error={errors.date?.message} htmlFor="pu-date"><Input id="pu-date" type="date" invalid={!!errors.date} {...register('date')} /></Field>
        <Field label="Payment status" htmlFor="pu-pay"><Select id="pu-pay" {...register('paymentStatus')}><option value="unpaid">Unpaid</option><option value="partial">Partially paid (half)</option><option value="paid">Paid</option></Select></Field>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between"><h3 className="font-bold">Products</h3><Button type="button" size="sm" variant="soft" onClick={() => append(blank)}><Plus className="h-4 w-4" />Add product</Button></div>
        {errors.items?.message && <p role="alert" className="mb-2 text-xs font-semibold text-destructive">{errors.items.message}</p>}
        <ul className="space-y-3">
          {fields.map((f, i) => {
            const e = errors.items?.[i] || {}
            return (
              <li key={f.id} className="rounded-lg border border-border p-3">
                <div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Item {i + 1}</p>{fields.length > 1 && <button type="button" aria-label={`Remove item ${i + 1}`} onClick={() => remove(i)} className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="h-4 w-4" /></button>}</div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Field label="Product" required error={e.productId?.message} className="sm:col-span-2">
                    <Select aria-label={`Product ${i + 1}`} invalid={!!e.productId} {...register(`items.${i}.productId`, { onChange: (ev) => { const p = products.find((x) => x.id === ev.target.value); if (p) { setValue(`items.${i}.sellingPrice`, p.price); setValue(`items.${i}.purchasePrice`, Math.round(p.price * 0.72)) } } })}>
                      <option value="">Choose…</option>{sorted.map((p) => <option key={p.id} value={p.id}>{p.brand} {p.strength}</option>)}
                    </Select>
                  </Field>
                  <Field label="Batch number" required error={e.batchNo?.message}><Input aria-label={`Batch number ${i + 1}`} invalid={!!e.batchNo} {...register(`items.${i}.batchNo`)} /></Field>
                  <Field label="Expiry date" required error={e.expiry?.message}><Input aria-label={`Expiry ${i + 1}`} type="date" invalid={!!e.expiry} {...register(`items.${i}.expiry`)} /></Field>
                  <Field label="Quantity" required error={e.qty?.message}><Input aria-label={`Quantity ${i + 1}`} type="number" inputMode="numeric" min="1" invalid={!!e.qty} {...register(`items.${i}.qty`)} /></Field>
                  <Field label="Purchase price (৳)" required error={e.purchasePrice?.message}><Input aria-label={`Purchase price ${i + 1}`} type="number" inputMode="decimal" invalid={!!e.purchasePrice} {...register(`items.${i}.purchasePrice`)} /></Field>
                  <Field label="Selling price (৳)" required error={e.sellingPrice?.message}><Input aria-label={`Selling price ${i + 1}`} type="number" inputMode="decimal" invalid={!!e.sellingPrice} {...register(`items.${i}.sellingPrice`)} /></Field>
                  <p className="self-end pb-3 text-right text-sm font-bold text-primary-dark">{formatBDT((Number(items[i]?.qty) || 0) * (Number(items[i]?.purchasePrice) || 0))}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Discount (৳)" error={errors.discount?.message} htmlFor="pu-disc"><Input id="pu-disc" type="number" inputMode="decimal" min="0" invalid={!!errors.discount} {...register('discount')} /></Field>
        <Field label="Tax (placeholder)" htmlFor="pu-tax" hint="Not calculated in this demo"><Input id="pu-tax" value="0%" disabled readOnly /></Field>
      </div>
      <dl className="space-y-1 rounded-lg bg-muted p-3 text-sm">
        <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-semibold">{formatBDT(gross)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd className="font-semibold">− {formatBDT(discount)}</dd></div>
        <div className="flex justify-between border-t border-border pt-1 text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold text-primary-dark">{formatBDT(total)}</dd></div>
      </dl>
    </form>
  )
}

function Detail({ id }) {
  const { purchases, suppliers, products, recordSupplierPayment } = useDemoStore()
  const [amt, setAmt] = useState('')
  const p = purchases.find((x) => x.id === id)
  if (!p) return null
  const due = p.total - p.paid
  const history = p.payments || (p.paid > 0 ? [{ id: 'base', date: p.date, amount: p.paid, method: 'Recorded at purchase' }] : [])
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-base font-extrabold">{p.invoiceNo}</p><p className="text-muted-foreground">{suppliers.find((s) => s.id === p.supplierId)?.company} · {formatDate(p.date)}</p></div><StatusBadge status={p.paymentStatus} /></div>
      {p.archived && <p className="rounded-md bg-muted p-2.5 text-xs text-muted-foreground">Archived sample invoice from a previous month. Item details are not kept.</p>}
      {p.items.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {p.items.map((i, n) => { const pr = products.find((x) => x.id === i.productId); return <li key={n} className="flex justify-between gap-3 px-3 py-2"><span>{pr ? `${pr.brand} ${pr.strength}` : 'Removed product'}<span className="block text-xs text-muted-foreground">Batch {i.batchNo} · {i.qty} × {formatBDT(i.purchasePrice)}</span></span><span className="font-semibold">{formatBDT(i.qty * i.purchasePrice)}</span></li> })}
        </ul>
      )}
      <dl className="space-y-1">
        <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd>{formatBDT(p.discount)}</dd></div>
        <div className="flex justify-between"><dt className="font-bold">Total</dt><dd className="font-extrabold">{formatBDT(p.total)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Paid</dt><dd>{formatBDT(p.paid)}</dd></div>
        <div className="flex justify-between"><dt className="font-bold">Outstanding</dt><dd className="font-extrabold text-[#a8650a]">{formatBDT(due)}</dd></div>
      </dl>
      {due > 0 && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(amt); if (!n || n <= 0) return toast.error('Enter an amount'); if (n > due) return toast.error(`Maximum payable is ${formatBDT(due)}`); recordSupplierPayment(p.id, n); setAmt(''); toast.success('Payment recorded') }}>
          <Input aria-label="Payment amount" type="number" inputMode="decimal" placeholder="Amount (৳)" value={amt} onChange={(e) => setAmt(e.target.value)} />
          <Button type="submit">Record payment</Button>
          <Button type="button" variant="outline" onClick={() => setAmt(String(due))}>Full</Button>
        </form>
      )}
      <div>
        <h3 className="mb-1 font-bold">Payment history</h3>
        {history.length === 0 ? <p className="text-muted-foreground">No payments yet.</p> : <ul className="divide-y divide-border rounded-lg border border-border">{history.map((h) => <li key={h.id} className="flex justify-between px-3 py-2"><span>{formatDateTime(h.date)}<span className="block text-xs text-muted-foreground">{h.method}</span></span><span className="font-semibold">{formatBDT(h.amount)}</span></li>)}</ul>}
      </div>
    </div>
  )
}

export default function Purchases() {
  const [sp, setSp] = useSearchParams()
  const { purchases, suppliers } = useDemoStore()
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(null)
  const [tab, setTab] = useState('all')
  useEffect(() => { if (sp.get('new')) { setOpen(true); setSp({}, { replace: true }) } }, [sp, setSp])

  const rows = [...purchases].sort((a, b) => b.date.localeCompare(a.date)).filter((p) => tab === 'all' || (tab === 'due' ? p.total - p.paid > 0 : p.paymentStatus === 'paid'))
  const total = purchases.reduce((t, p) => t + p.total, 0)
  const outstanding = purchases.reduce((t, p) => t + (p.total - p.paid), 0)
  const stats = [['Invoices', purchases.length], ['Total purchased', formatBDT(total)], ['Outstanding to suppliers', formatBDT(outstanding)]]

  return (
    <div className="space-y-4">
      <PageHeader title="Purchases" subtitle="Recording a purchase adds batches to inventory and creates stock movements." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />New purchase</Button>} />
      <div className="grid grid-cols-3 gap-2.5">{stats.map(([l, v]) => <div key={l} className="rounded-lg border border-border bg-card p-3 shadow-soft"><p className="text-xs font-semibold text-muted-foreground">{l}</p><p className="mt-0.5 text-base font-extrabold text-primary-dark md:text-lg">{v}</p></div>)}</div>
      <Tabs value={tab} onChange={setTab} items={[['all', 'All', purchases.length], ['due', 'Payment due'], ['paid', 'Paid']]} />
      <Card>
        <DataTable rows={rows} onRowClick={(p) => setView(p.id)} empty={<EmptyState icon={ClipboardList} title="No purchases" />} columns={[
          { key: 'i', label: 'Invoice', render: (p) => <span className="font-bold">{p.invoiceNo}{p.archived && <span className="ml-1.5 text-[10px] font-semibold text-muted-foreground">archived</span>}</span> },
          { key: 's', label: 'Supplier', render: (p) => suppliers.find((s) => s.id === p.supplierId)?.company || '—' },
          { key: 'd', label: 'Date', render: (p) => formatDate(p.date) },
          { key: 'n', label: 'Items', align: 'right', render: (p) => p.items.length || '—' },
          { key: 't', label: 'Total', align: 'right', render: (p) => <span className="font-semibold">{formatBDT(p.total)}</span> },
          { key: 'o', label: 'Due', align: 'right', render: (p) => formatBDT(p.total - p.paid) },
          { key: 'st', label: 'Payment', render: (p) => <StatusBadge status={p.paymentStatus} /> },
        ]} />
      </Card>
      <Modal open={open} onOpenChange={setOpen} variant="drawer" wide title="New purchase" description="Add one or more products from a supplier invoice." footer={<Button type="submit" form="purchase-form" size="lg" className="w-full">Record purchase</Button>}>
        {open && <NewPurchase onDone={() => setOpen(false)} />}
      </Modal>
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} variant="drawer" title="Purchase details">{view && <Detail id={view} />}</Modal>
    </div>
  )
}
