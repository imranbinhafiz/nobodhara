import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Plus, Search, SlidersHorizontal, Boxes } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Select } from '@/components/Field'
import { Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader, Tabs } from '@/components/PageBits'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { availableQty, batchStatus, productStockStatus, sellableBatches } from '@/utils/inventory'
import { expiredBatches, expiringBatches, inventoryValue, lowStockProducts, stockUnits } from '@/utils/analytics'
import { formatBDT, formatNumber } from '@/utils/currency'
import { daysUntil, formatDate, formatDateTime, isoDaysFromNow } from '@/utils/date'
import { MOVE } from './Overview'

const REASONS = [
  ['adjust-add', 'Stock adjustment: add units', 1, 'adjustment'],
  ['adjust-remove', 'Stock adjustment: remove units', -1, 'adjustment'],
  ['stock-out', 'Manual stock-out', -1, 'stock-out'],
  ['damaged', 'Damaged', -1, 'damaged'],
  ['expired', 'Expired write-off', -1, 'expired'],
  ['returned', 'Returned to supplier', -1, 'returned'],
]

function AdjustForm({ batch, product, onDone }) {
  const adjustStock = useDemoStore((s) => s.adjustStock)
  const schema = z.object({
    reason: z.string(),
    qty: z.coerce.number({ invalid_type_error: 'Enter a quantity' }).int('Whole units only').positive('Must be above 0'),
    note: z.string().max(120, 'Keep this under 120 characters'),
  })
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: batch.expired ? 'expired' : 'adjust-remove', qty: '', note: '' } })
  const reason = watch('reason')
  const [, , sign, type] = REASONS.find((r) => r[0] === reason)
  return (
    <form id="adjust-form" noValidate className="space-y-3" onSubmit={handleSubmit((d) => {
      if (sign < 0 && d.qty > batch.qty) return setError('qty', { message: `Only ${batch.qty} units in this batch` })
      const res = adjustStock(batch.id, sign * d.qty, type, d.note)
      if (res.error) return toast.error(res.error)
      toast.success('Stock updated and movement recorded'); onDone()
    })}>
      <div className="rounded-lg bg-muted p-3 text-sm"><p className="font-bold">{product?.brand} {product?.strength}</p><p className="text-muted-foreground">Batch {batch.batchNo} · {batch.qty} units · expires {formatDate(batch.expiry)}</p></div>
      <Field label="Action" htmlFor="adj-reason"><Select id="adj-reason" {...register('reason')}>{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
      <Field label="Quantity" required error={errors.qty?.message} htmlFor="adj-qty"><Input id="adj-qty" type="number" inputMode="numeric" min="1" invalid={!!errors.qty} {...register('qty')} /></Field>
      <Field label="Note (optional)" error={errors.note?.message} htmlFor="adj-note"><Input id="adj-note" placeholder="e.g. Cracked bottles found" {...register('note')} /></Field>
    </form>
  )
}

function StockInForm({ onDone }) {
  const { products, suppliers, stockIn } = useDemoStore()
  const schema = z.object({
    productId: z.string().min(1, 'Choose a product'),
    batchNo: z.string().trim().min(2, 'Enter the batch number'),
    qty: z.coerce.number({ invalid_type_error: 'Enter a quantity' }).int('Whole units only').positive('Must be above 0'),
    purchasePrice: z.coerce.number({ invalid_type_error: 'Enter a price' }).positive('Must be above 0'),
    sellingPrice: z.coerce.number({ invalid_type_error: 'Enter a price' }).positive('Must be above 0'),
    mfgDate: z.string().optional(),
    expiry: z.string().min(1, 'Enter the expiry date').refine((v) => v > isoDaysFromNow(0), 'Expiry must be in the future'),
    supplierId: z.string().min(1, 'Choose a supplier'),
    note: z.string().max(120),
  })
  const { register, handleSubmit, setValue, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { productId: '', batchNo: '', qty: '', purchasePrice: '', sellingPrice: '', mfgDate: '', expiry: '', supplierId: '', note: '' } })
  return (
    <form id="stockin-form" noValidate className="space-y-3" onSubmit={handleSubmit((d) => { stockIn(d); toast.success('Stock added as a new batch'); onDone() })}>
      <Field label="Product" required error={errors.productId?.message} htmlFor="si-prod">
        <Select id="si-prod" invalid={!!errors.productId} {...register('productId', { onChange: (e) => { const p = products.find((x) => x.id === e.target.value); if (p) { setValue('sellingPrice', p.price); setValue('purchasePrice', Math.round(p.price * 0.72)) } } })}>
          <option value="">Choose…</option>{[...products].sort((a, b) => a.brand.localeCompare(b.brand)).map((p) => <option key={p.id} value={p.id}>{p.brand} {p.strength}</option>)}
        </Select>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Batch number" required error={errors.batchNo?.message} htmlFor="si-batch"><Input id="si-batch" invalid={!!errors.batchNo} {...register('batchNo')} /></Field>
        <Field label="Quantity" required error={errors.qty?.message} htmlFor="si-qty"><Input id="si-qty" type="number" inputMode="numeric" min="1" invalid={!!errors.qty} {...register('qty')} /></Field>
        <Field label="Purchase price (৳)" required error={errors.purchasePrice?.message} htmlFor="si-pp"><Input id="si-pp" type="number" inputMode="decimal" invalid={!!errors.purchasePrice} {...register('purchasePrice')} /></Field>
        <Field label="Selling price (৳)" required error={errors.sellingPrice?.message} htmlFor="si-sp"><Input id="si-sp" type="number" inputMode="decimal" invalid={!!errors.sellingPrice} {...register('sellingPrice')} /></Field>
        <Field label="Manufacturing date" htmlFor="si-mfg"><Input id="si-mfg" type="date" {...register('mfgDate')} /></Field>
        <Field label="Expiry date" required error={errors.expiry?.message} htmlFor="si-exp"><Input id="si-exp" type="date" invalid={!!errors.expiry} {...register('expiry')} /></Field>
      </div>
      <Field label="Supplier" required error={errors.supplierId?.message} htmlFor="si-sup"><Select id="si-sup" invalid={!!errors.supplierId} {...register('supplierId')}><option value="">Choose…</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.company}</option>)}</Select></Field>
      <Field label="Note (optional)" htmlFor="si-note" hint="For supplier invoices, use Purchases so costs and payments are tracked."><Input id="si-note" {...register('note')} /></Field>
    </form>
  )
}

export default function Inventory() {
  const { products, batches, suppliers, movements } = useDemoStore()
  const [tab, setTab] = useState('overview')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [adjust, setAdjust] = useState(null)
  const [stockInOpen, setStockInOpen] = useState(false)
  const [limit, setLimit] = useState(50)

  const prod = (id) => products.find((p) => p.id === id)
  const sup = (id) => suppliers.find((s) => s.id === id)?.company || '—'
  const match = (id) => { const p = prod(id); return !q.trim() || (p && `${p.brand} ${p.generic} ${p.strength}`.toLowerCase().includes(q.trim().toLowerCase())) }

  const low = useMemo(() => lowStockProducts(products, batches), [products, batches])
  const expiring = useMemo(() => expiringBatches(batches), [batches])
  const expired = useMemo(() => expiredBatches(batches), [batches])
  const writeoffTypes = ['damaged', 'returned', 'expired', 'return-in']
  const writeoffs = movements.filter((m) => writeoffTypes.includes(m.type))

  const batchCols = [
    { key: 'p', label: 'Product', render: (b) => <span className="font-semibold">{prod(b.productId)?.brand} <span className="text-muted-foreground">{prod(b.productId)?.strength}</span></span> },
    { key: 'n', label: 'Batch', render: (b) => b.batchNo },
    { key: 'q', label: 'Qty', align: 'right', render: (b) => <span className="font-bold">{b.qty}</span> },
    { key: 'pp', label: 'Cost', align: 'right', render: (b) => formatBDT(b.purchasePrice) },
    { key: 'sp', label: 'Price', align: 'right', render: (b) => formatBDT(b.sellingPrice) },
    { key: 'm', label: 'Mfg', render: (b) => formatDate(b.mfgDate) },
    { key: 'e', label: 'Expiry', render: (b) => <span>{formatDate(b.expiry)}<span className="block text-xs text-muted-foreground">{daysUntil(b.expiry) < 0 ? `${-daysUntil(b.expiry)} days ago` : `in ${daysUntil(b.expiry)} days`}</span></span> },
    { key: 's', label: 'Supplier', render: (b) => <span className="text-xs">{sup(b.supplierId)}</span> },
    { key: 'r', label: 'Ref', render: (b) => <span className="text-xs text-muted-foreground">{b.purchaseRef}</span> },
    { key: 'st', label: 'Status', render: (b) => <StatusBadge status={batchStatus(b)} /> },
    { key: 'a', label: '', align: 'right', render: (b) => <Button size="sm" variant="outline" disabled={b.qty === 0 && false} onClick={() => setAdjust({ ...b, expired: batchStatus(b) === 'expired' })}><SlidersHorizontal className="h-3.5 w-3.5" />Adjust</Button> },
  ]
  const batchRows = batches
    .filter((b) => match(b.productId) && (!status || batchStatus(b) === status))
    .sort((a, b) => prod(a.productId)?.brand.localeCompare(prod(b.productId)?.brand || '') || a.expiry.localeCompare(b.expiry))

  const overviewRows = products.filter((p) => match(p.id)).map((p) => {
    const mine = batches.filter((b) => b.productId === p.id)
    return { id: p.id, p, qty: availableQty(batches, p.id), batches: sellableBatches(batches, p.id).length, total: mine.length, value: mine.filter((b) => daysUntil(b.expiry) >= 0).reduce((t, b) => t + b.qty * b.purchasePrice, 0), st: productStockStatus(batches, p) }
  }).sort((a, b) => a.p.brand.localeCompare(b.p.brand))

  const moveCols = [
    { key: 'at', label: 'When', render: (m) => <span className="text-xs">{formatDateTime(m.at)}</span> },
    { key: 'p', label: 'Product', render: (m) => <span className="font-semibold">{prod(m.productId)?.brand || 'Removed product'}</span> },
    { key: 'b', label: 'Batch', render: (m) => batches.find((b) => b.id === m.batchId)?.batchNo || '—' },
    { key: 't', label: 'Type', render: (m) => MOVE[m.type] || m.type },
    { key: 'q', label: 'Qty', align: 'right', render: (m) => <span className={`font-bold ${m.qty < 0 ? 'text-destructive' : 'text-primary'}`}>{m.qty > 0 ? '+' : ''}{m.qty}</span> },
    { key: 'r', label: 'Reference', render: (m) => <span className="text-xs text-muted-foreground">{m.ref}</span> },
  ]
  const moveRows = [...movements].filter((m) => match(m.productId)).sort((a, b) => b.at.localeCompare(a.at))

  const stats = [['Sellable units', formatNumber(stockUnits(batches))], ['Stock value (cost)', formatBDT(inventoryValue(batches))], ['Low stock', low.length], ['Near expiry', expiring.length], ['Expired in stock', expired.length]]
  const none = (t) => <EmptyState icon={Boxes} title={t} />

  return (
    <div className="space-y-4">
      <PageHeader title="Inventory" subtitle="Stock is calculated from batches. Sales use the earliest-expiring batch first (FEFO)." actions={<>
        <Button variant="outline" onClick={() => setStockInOpen(true)}><Plus className="h-4 w-4" />Stock in</Button>
        <Button asChild><Link to="/admin/purchases?new=1">New purchase</Link></Button>
      </>} />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-5">
        {stats.map(([l, v]) => <div key={l} className="rounded-lg border border-border bg-card p-3 shadow-soft"><p className="text-xs font-semibold text-muted-foreground">{l}</p><p className="mt-0.5 text-lg font-extrabold text-primary-dark">{v}</p></div>)}
      </div>

      <Tabs value={tab} onChange={setTab} items={[['overview', 'Stock overview'], ['batches', 'Batches', batches.length], ['low', 'Low stock', low.length], ['expiring', 'Expiring', expiring.length], ['expired', 'Expired', expired.length], ['writeoffs', 'Damaged & returns', writeoffs.length], ['moves', 'Movement history']]} />

      {(tab === 'overview' || tab === 'batches' || tab === 'moves') && (
        <div className="grid gap-2 sm:grid-cols-[1fr_200px]">
          <div className="flex h-11 items-center gap-2 rounded-md border border-border bg-card px-3 focus-within:border-primary"><Search className="h-4 w-4 text-muted-foreground" /><input aria-label="Search stock" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product or generic…" className="h-full w-full bg-transparent outline-none" /></div>
          {tab === 'batches' && <Select aria-label="Batch status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="in-stock">In stock</option><option value="low">Low stock</option><option value="near-expiry">Near expiry</option><option value="expired">Expired</option><option value="out">Out of stock</option></Select>}
        </div>
      )}

      <Card>
        {tab === 'overview' && <DataTable rows={overviewRows} empty={none('No products match')} columns={[
          { key: 'p', label: 'Product', render: (r) => <span className="font-semibold">{r.p.brand} <span className="text-muted-foreground">{r.p.strength}</span></span> },
          { key: 'q', label: 'Available', align: 'right', render: (r) => <span className="font-bold">{r.qty}</span> },
          { key: 'm', label: 'Minimum', align: 'right', render: (r) => r.p.minStock },
          { key: 'b', label: 'Active batches', align: 'right', render: (r) => r.batches },
          { key: 'v', label: 'Value (cost)', align: 'right', render: (r) => formatBDT(r.value) },
          { key: 's', label: 'Status', render: (r) => <StatusBadge status={r.st} /> },
        ]} />}
        {tab === 'batches' && <DataTable rows={batchRows} columns={batchCols} empty={none('No batches match')} />}
        {tab === 'low' && <DataTable rows={low.map((x) => ({ id: x.p.id, ...x }))} empty={none('No low-stock products')} columns={[
          { key: 'p', label: 'Product', render: (r) => <span className="font-semibold">{r.p.brand} {r.p.strength}</span> },
          { key: 'q', label: 'Available', align: 'right', render: (r) => <span className="font-bold">{r.qty}</span> },
          { key: 'm', label: 'Minimum', align: 'right', render: (r) => r.p.minStock },
          { key: 's', label: 'Status', render: (r) => <StatusBadge status={r.qty === 0 ? 'out' : 'low'} /> },
          { key: 'a', label: '', align: 'right', render: () => <Button asChild size="sm" variant="soft"><Link to="/admin/purchases?new=1">Restock</Link></Button> },
        ]} />}
        {tab === 'expiring' && <DataTable rows={expiring} columns={batchCols} empty={none('Nothing is close to expiry')} />}
        {tab === 'expired' && <DataTable rows={expired} columns={batchCols} empty={none('No expired stock on the shelf')} />}
        {tab === 'writeoffs' && <DataTable rows={writeoffs.sort((a, b) => b.at.localeCompare(a.at))} columns={moveCols} empty={none('No damaged or returned stock recorded yet')} />}
        {tab === 'moves' && (
          <>
            <DataTable rows={moveRows.slice(0, limit)} columns={moveCols} empty={none('No movements')} />
            {moveRows.length > limit && <div className="border-t border-border p-3 text-center"><Button variant="outline" onClick={() => setLimit(limit + 50)}>Show more ({moveRows.length - limit} left)</Button></div>}
          </>
        )}
      </Card>

      <Modal open={!!adjust} onOpenChange={(o) => !o && setAdjust(null)} title="Adjust stock" description="Every change is recorded in the movement history." footer={<Button type="submit" form="adjust-form" size="lg" className="w-full">Apply change</Button>}>
        {adjust && <AdjustForm key={adjust.id} batch={adjust} product={prod(adjust.productId)} onDone={() => setAdjust(null)} />}
      </Modal>
      <Modal open={stockInOpen} onOpenChange={setStockInOpen} variant="drawer" title="Stock in" description="Add units as a new batch." footer={<Button type="submit" form="stockin-form" size="lg" className="w-full">Add stock</Button>}>
        {stockInOpen && <StockInForm onDone={() => setStockInOpen(false)} />}
      </Modal>
    </div>
  )
}
