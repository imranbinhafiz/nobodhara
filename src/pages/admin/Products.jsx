import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Plus, Search, Pencil, Eye, Trash2, EyeOff, ImagePlus, PackageSearch } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Select, Textarea } from '@/components/Field'
import { Modal, ConfirmDialog } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader } from '@/components/PageBits'
import ProductImage from '@/components/ProductImage'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { categories } from '@/data/categories'
import { manufacturers } from '@/data/products'
import { availableQty, batchStatus, productStockStatus } from '@/utils/inventory'
import { formatBDT } from '@/utils/currency'
import { formatDate } from '@/utils/date'

const FORMS = ['Tablet', 'Capsule', 'Suspension', 'Powder', 'Lotion', 'Gel', 'Paste', 'Liquid', 'Strips', 'Device', 'Pack', 'Box', 'Bottle', 'Wipes', 'Bag']
const UNITS = ['strip', 'pack', 'piece', 'bottle', 'box', 'sachet', 'tube']

const schema = z.object({
  brand: z.string().trim().min(2, 'Enter the product / brand name'),
  generic: z.string().trim().min(2, 'Enter the generic name'),
  manufacturer: z.string().trim().min(2, 'Enter the manufacturer'),
  category: z.string().min(1, 'Choose a category'),
  strength: z.string().trim().min(1, 'Enter strength or size'),
  form: z.string().min(1, 'Choose a dosage form'),
  pack: z.string().trim().min(1, 'Enter the pack size'),
  unit: z.string().min(1, 'Choose a unit'),
  price: z.coerce.number({ invalid_type_error: 'Enter a price' }).positive('Price must be above 0'),
  discount: z.coerce.number().min(0, 'Cannot be negative').max(90, 'Maximum 90%'),
  minStock: z.coerce.number().int('Whole numbers only').min(0, 'Cannot be negative'),
  barcode: z.string().trim().regex(/^(\d{8,14})?$/, 'Barcode should be 8 to 14 digits'),
  description: z.string().max(400, 'Keep this under 400 characters'),
  rx: z.boolean(),
})

/** Shrinks an uploaded picture so it stays small in LocalStorage. */
function toSmallDataUrl(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, 360 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')) }
    img.src = url
  })
}

function ProductForm({ initial, onDone }) {
  const saveProduct = useDemoStore((s) => s.saveProduct)
  const defaultMin = useDemoStore((s) => s.settings.lowStockThreshold) ?? 20
  const [image, setImage] = useState(initial?.image || '')
  const fileRef = useRef(null)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      brand: initial?.brand || '', generic: initial?.generic || '', manufacturer: initial?.manufacturer || '', category: initial?.category || '',
      strength: initial?.strength || '', form: initial?.form || '', pack: initial?.pack || '', unit: initial?.unit || 'strip',
      price: initial?.price ?? '', discount: initial?.discount ?? 0, minStock: initial?.minStock ?? defaultMin, barcode: initial?.barcode || '',
      description: initial?.description || '', rx: !!initial?.rx,
    },
  })
  const submit = (d) => {
    saveProduct({ ...initial, ...d, image })
    toast.success(initial ? 'Product updated' : 'Product added. Record a purchase to add stock.')
    onDone()
  }
  const pick = async (f) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('Please choose an image file.')
    try { setImage(await toSmallDataUrl(f)) } catch { toast.error('Could not read that image.') }
  }
  return (
    <form id="product-form" noValidate onSubmit={handleSubmit(submit)} className="space-y-3">
      <div className="flex items-center gap-3 rounded-lg border border-border p-3">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-border"><ProductImage product={{ ...initial, brand: 'Preview', form: 'Tablet', image }} /></div>
        <div className="min-w-0">
          <p className="text-sm font-bold">Product image</p>
          <p className="text-xs text-muted-foreground">Optional. Stays in this browser. A drawn illustration is used if empty.</p>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
          <div className="mt-1.5 flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}><ImagePlus className="h-4 w-4" />Choose</Button>
            {image && <Button type="button" size="sm" variant="ghost" onClick={() => setImage('')}>Remove</Button>}
          </div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Product name" required error={errors.brand?.message} htmlFor="f-brand"><Input id="f-brand" invalid={!!errors.brand} {...register('brand')} /></Field>
        <Field label="Generic name" required error={errors.generic?.message} htmlFor="f-generic"><Input id="f-generic" invalid={!!errors.generic} {...register('generic')} /></Field>
        <Field label="Manufacturer" required error={errors.manufacturer?.message} htmlFor="f-mfr">
          <Input id="f-mfr" list="mfr-list" invalid={!!errors.manufacturer} {...register('manufacturer')} />
          <datalist id="mfr-list">{manufacturers.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
        <Field label="Category" required error={errors.category?.message} htmlFor="f-cat">
          <Select id="f-cat" invalid={!!errors.category} {...register('category')}><option value="">Choose…</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select>
        </Field>
        <Field label="Strength / size" required error={errors.strength?.message} htmlFor="f-str"><Input id="f-str" placeholder="500 mg" invalid={!!errors.strength} {...register('strength')} /></Field>
        <Field label="Dosage form" required error={errors.form?.message} htmlFor="f-form">
          <Select id="f-form" invalid={!!errors.form} {...register('form')}><option value="">Choose…</option>{FORMS.map((f) => <option key={f}>{f}</option>)}</Select>
        </Field>
        <Field label="Pack size" required error={errors.pack?.message} htmlFor="f-pack"><Input id="f-pack" placeholder="10 tablets" invalid={!!errors.pack} {...register('pack')} /></Field>
        <Field label="Unit of measurement" required error={errors.unit?.message} htmlFor="f-unit"><Select id="f-unit" {...register('unit')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</Select></Field>
        <Field label="Selling price (৳)" required error={errors.price?.message} htmlFor="f-price"><Input id="f-price" type="number" inputMode="decimal" min="0" step="1" invalid={!!errors.price} {...register('price')} /></Field>
        <Field label="Discount (%)" error={errors.discount?.message} htmlFor="f-disc"><Input id="f-disc" type="number" inputMode="numeric" min="0" max="90" invalid={!!errors.discount} {...register('discount')} /></Field>
        <Field label="Minimum stock level" error={errors.minStock?.message} htmlFor="f-min"><Input id="f-min" type="number" inputMode="numeric" min="0" invalid={!!errors.minStock} {...register('minStock')} /></Field>
        <Field label="Barcode" error={errors.barcode?.message} htmlFor="f-bar"><Input id="f-bar" inputMode="numeric" invalid={!!errors.barcode} {...register('barcode')} /></Field>
      </div>
      <Field label="Description" error={errors.description?.message} htmlFor="f-desc"><Textarea id="f-desc" rows={3} invalid={!!errors.description} {...register('description')} /></Field>
      <label className="flex min-h-11 items-center gap-3 rounded-md border border-border p-3 text-sm font-semibold">
        <input type="checkbox" className="h-4 w-4 accent-[#176B50]" {...register('rx')} />Prescription required
      </label>
    </form>
  )
}

function Detail({ p, onEdit }) {
  const { batches, products } = useDemoStore()
  const mine = batches.filter((b) => b.productId === p.id).sort((a, b) => a.expiry.localeCompare(b.expiry))
  const rows = [['Brand', p.brand], ['Generic', p.generic], ['Manufacturer', p.manufacturer], ['Category', categories.find((c) => c.slug === p.category)?.name], ['Strength', p.strength], ['Form', p.form], ['Pack size', p.pack], ['Unit', p.unit], ['Price', `${formatBDT(p.price)}${p.discount ? ` (${p.discount}% off)` : ''}`], ['Barcode', p.barcode || '—'], ['Minimum stock', p.minStock], ['Prescription', p.rx ? 'Required' : 'Not required'], ['Available (sellable)', availableQty(batches, p.id)]]
  return (
    <div className="space-y-4">
      <div className="mx-auto w-40 overflow-hidden rounded-lg border border-border"><ProductImage product={p} /></div>
      <dl className="divide-y divide-border rounded-lg border border-border text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-3 py-2"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
      </dl>
      <p className="text-sm text-muted-foreground">{p.description}</p>
      <div>
        <h3 className="mb-2 font-bold">Batches (earliest expiry sold first)</h3>
        {mine.length === 0 ? <p className="text-sm text-muted-foreground">No batches yet. Record a purchase to add stock.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border text-sm">
            {mine.map((b) => <li key={b.id} className="flex items-center justify-between gap-2 px-3 py-2"><span><span className="font-semibold">{b.batchNo}</span><span className="block text-xs text-muted-foreground">{b.qty} units · exp {formatDate(b.expiry)}</span></span><StatusBadge status={batchStatus(b)} /></li>)}
          </ul>
        )}
      </div>
      <Button size="lg" className="w-full" onClick={onEdit}><Pencil className="h-4 w-4" />Edit product</Button>
    </div>
  )
}

export default function AdminProducts() {
  const [sp, setSp] = useSearchParams()
  const { products, batches, saveProduct, deleteProduct } = useDemoStore()
  const [q, setQ] = useState(sp.get('q') || '')
  const [cat, setCat] = useState('')
  const [mfr, setMfr] = useState('')
  const [stock, setStock] = useState('')
  const [edit, setEdit] = useState(null) // null | {} | product
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)

  useEffect(() => { if (sp.get('new')) { setEdit({}); setSp({}, { replace: true }) } }, [sp, setSp])

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return products
      .filter((p) => (!t || [p.brand, p.generic, p.manufacturer, p.strength, p.barcode].join(' ').toLowerCase().includes(t))
        && (!cat || p.category === cat) && (!mfr || p.manufacturer === mfr)
        && (!stock || (stock === 'inactive' ? !p.active : p.active && productStockStatus(batches, p) === stock)))
      .sort((a, b) => a.brand.localeCompare(b.brand))
  }, [products, batches, q, cat, mfr, stock])

  const cols = [
    { key: 'p', label: 'Product', render: (p) => (
      <div className="flex items-center gap-3"><div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-border"><ProductImage product={p} /></div>
        <div className="min-w-0"><p className="truncate font-bold">{p.brand} <span className="font-semibold text-muted-foreground">{p.strength}</span></p><p className="truncate text-xs text-muted-foreground">{p.generic}</p></div></div>
    ) },
    { key: 'c', label: 'Category', render: (p) => categories.find((c) => c.slug === p.category)?.name },
    { key: 'm', label: 'Manufacturer', render: (p) => p.manufacturer },
    { key: 'pr', label: 'Price', align: 'right', render: (p) => formatBDT(p.price) },
    { key: 's', label: 'Stock', render: (p) => { const st = productStockStatus(batches, p); return <div className="flex items-center gap-2"><span className="font-semibold">{availableQty(batches, p.id)}</span><StatusBadge status={st} /></div> } },
    { key: 'rx', label: 'Rx', render: (p) => (p.rx ? <span className="text-xs font-bold text-[#8a5a10]">Rx</span> : <span className="text-muted-foreground">—</span>) },
    { key: 'a', label: 'Status', render: (p) => <StatusBadge status={p.active ? 'active' : 'inactive'} /> },
    { key: 'x', label: '', align: 'right', render: (p) => (
      <div className="flex justify-end">
        {[['View', Eye, () => setView(p)], ['Edit', Pencil, () => setEdit(p)], [p.active ? 'Deactivate' : 'Activate', EyeOff, () => { saveProduct({ id: p.id, active: !p.active }); toast.success(p.active ? 'Product deactivated (hidden from store)' : 'Product activated') }], ['Delete', Trash2, () => setDel(p)]].map(([l, Icon, fn]) => (
          <button key={l} aria-label={`${l} ${p.brand}`} title={l} onClick={fn} className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><Icon className="h-4 w-4" /></button>
        ))}
      </div>
    ) },
  ]

  return (
    <div>
      <PageHeader title="Products" subtitle={`${rows.length} of ${products.length} products`} actions={<Button onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add product</Button>} />
      <Card className="mb-4 p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex h-11 items-center gap-2 rounded-md border border-border bg-card px-3 focus-within:border-primary"><Search className="h-4 w-4 text-muted-foreground" /><input aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, generic, barcode…" className="h-full w-full bg-transparent outline-none" /></div>
          <Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select>
          <Select aria-label="Manufacturer" value={mfr} onChange={(e) => setMfr(e.target.value)}><option value="">All manufacturers</option>{manufacturers.map((m) => <option key={m}>{m}</option>)}</Select>
          <Select aria-label="Stock status" value={stock} onChange={(e) => setStock(e.target.value)}><option value="">All stock levels</option><option value="in-stock">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option><option value="inactive">Inactive</option></Select>
        </div>
      </Card>
      <Card>
        <DataTable columns={cols} rows={rows} empty={<EmptyState icon={PackageSearch} title="No products match" text="Try clearing a filter." action={<Button variant="soft" onClick={() => { setQ(''); setCat(''); setMfr(''); setStock('') }}>Clear filters</Button>} />} />
      </Card>

      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} variant="drawer" wide title={edit?.id ? 'Edit product' : 'Add product'} footer={<Button type="submit" form="product-form" size="lg" className="w-full">{edit?.id ? 'Save changes' : 'Add product'}</Button>}>
        {edit && <ProductForm key={edit.id || 'new'} initial={edit.id ? edit : null} onDone={() => setEdit(null)} />}
      </Modal>
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} variant="drawer" title={view ? `${view.brand} ${view.strength}` : ''} description={view?.generic}>
        {view && <Detail p={products.find((x) => x.id === view.id) || view} onEdit={() => { setEdit(view); setView(null) }} />}
      </Modal>
      <ConfirmDialog open={!!del} onOpenChange={(o) => !o && setDel(null)} danger title="Delete product?" confirmLabel="Delete" message={`${del?.brand} ${del?.strength || ''} and all of its stock batches will be removed from this demo. Past sales keep their records. Consider deactivating instead.`} onConfirm={() => { deleteProduct(del.id); toast.success('Product deleted') }} />
    </div>
  )
}
