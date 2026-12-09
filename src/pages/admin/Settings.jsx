import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ImagePlus, RotateCcw } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Select, Textarea } from '@/components/Field'
import { ConfirmDialog } from '@/components/Modal'
import { Card, CardHeader, PageHeader } from '@/components/PageBits'
import { LogoMark } from '@/components/Logo'
import { useDemoStore } from '@/store/useDemoStore'
import { LANGS } from '@/utils/i18n'

const phone = z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number')

function toSmallDataUrl(file, max = 200) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/png'))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')) }
    img.src = url
  })
}

const Section = ({ title, subtitle, children }) => (<Card><CardHeader title={title} subtitle={subtitle} /><div className="space-y-3 p-4">{children}</div></Card>)

function ProfileCard() {
  const { settings, updateSettings } = useDemoStore()
  const fileRef = useRef(null)
  const schema = z.object({
    name: z.string().trim().min(2, 'Enter the pharmacy name'),
    phone, email: z.string().trim().email('Enter a valid email address'),
    address: z.string().trim().min(8, 'Enter the business address'),
    hours: z.string().trim().min(3, 'Enter the opening hours'),
  })
  const { register, handleSubmit, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: settings.name, phone: settings.phone, email: settings.email, address: settings.address, hours: settings.hours } })
  const pick = async (f) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('Please choose an image file.')
    try { updateSettings({ logo: await toSmallDataUrl(f) }); toast.success('Logo updated (shown on receipts)') } catch { toast.error('Could not read that image.') }
  }
  return (
    <Section title="Pharmacy profile" subtitle="Appears on the storefront footer, About page and receipts.">
      <div className="flex items-center gap-3 rounded-lg border border-border p-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white">{settings.logo ? <img src={settings.logo} alt="Pharmacy logo" className="h-full w-full object-contain" /> : <LogoMark className="h-12 w-12" />}</div>
        <div className="min-w-0">
          <p className="text-sm font-bold">Pharmacy logo</p>
          <p className="text-xs text-muted-foreground">Optional. Stays in this browser.</p>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
          <div className="mt-1.5 flex gap-2"><Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}><ImagePlus className="h-4 w-4" />Choose</Button>{settings.logo && <Button type="button" size="sm" variant="ghost" onClick={() => updateSettings({ logo: '' })}>Remove</Button>}</div>
        </div>
      </div>
      <form noValidate className="space-y-3" onSubmit={handleSubmit((d) => { updateSettings(d); toast.success('Profile saved') })}>
        <Field label="Pharmacy name" required error={errors.name?.message} htmlFor="s-name"><Input id="s-name" invalid={!!errors.name} {...register('name')} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone" required error={errors.phone?.message} htmlFor="s-phone"><Input id="s-phone" type="tel" invalid={!!errors.phone} {...register('phone')} /></Field>
          <Field label="Email" required error={errors.email?.message} htmlFor="s-email"><Input id="s-email" type="email" invalid={!!errors.email} {...register('email')} /></Field>
        </div>
        <Field label="Business address" required error={errors.address?.message} htmlFor="s-addr"><Textarea id="s-addr" rows={2} invalid={!!errors.address} {...register('address')} /></Field>
        <Field label="Opening hours" required error={errors.hours?.message} htmlFor="s-hours"><Input id="s-hours" invalid={!!errors.hours} {...register('hours')} /></Field>
        <Button type="submit" disabled={!isDirty}>Save profile</Button>
      </form>
    </Section>
  )
}

function InvoiceCard() {
  const { settings, updateSettings } = useDemoStore()
  const schema = z.object({
    invoicePrefix: z.string().trim().toUpperCase().regex(/^[A-Z]{2,6}$/, 'Use 2 to 6 letters, e.g. INV'),
    invoiceFooter: z.string().trim().min(3, 'Enter a short footer message').max(100, 'Keep this under 100 characters'),
  })
  const { register, handleSubmit, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { invoicePrefix: settings.invoicePrefix || 'INV', invoiceFooter: settings.invoiceFooter || 'Thank you for choosing us.' } })
  return (
    <Section title="Invoice settings" subtitle="Used by new POS sales and printed receipts.">
      <form noValidate className="space-y-3" onSubmit={handleSubmit((d) => { updateSettings(d); toast.success('Invoice settings saved') })}>
        <Field label="Invoice prefix" required error={errors.invoicePrefix?.message} hint="New POS invoices look like INV-2060" htmlFor="s-prefix"><Input id="s-prefix" invalid={!!errors.invoicePrefix} {...register('invoicePrefix')} /></Field>
        <Field label="Receipt footer" required error={errors.invoiceFooter?.message} htmlFor="s-footer"><Input id="s-footer" invalid={!!errors.invoiceFooter} {...register('invoiceFooter')} /></Field>
        <Field label="Currency" htmlFor="s-cur" hint="This demo supports Bangladeshi Taka only."><Select id="s-cur" disabled value="BDT" onChange={() => {}}><option value="BDT">BDT (৳) Bangladeshi Taka</option></Select></Field>
        <Button type="submit" disabled={!isDirty}>Save invoice settings</Button>
      </form>
    </Section>
  )
}

function DeliveryCard() {
  const { settings, updateSettings } = useDemoStore()
  const schema = z.object({
    deliveryCharge: z.coerce.number({ invalid_type_error: 'Enter an amount' }).min(0, 'Cannot be negative'),
    freeDeliveryAbove: z.coerce.number({ invalid_type_error: 'Enter an amount' }).min(0, 'Cannot be negative'),
    lowStockThreshold: z.coerce.number({ invalid_type_error: 'Enter a number' }).int('Whole numbers only').min(0, 'Cannot be negative'),
  })
  const { register, handleSubmit, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { deliveryCharge: settings.deliveryCharge, freeDeliveryAbove: settings.freeDeliveryAbove, lowStockThreshold: settings.lowStockThreshold } })
  return (
    <Section title="Delivery & stock" subtitle="Delivery rules apply to the cart and checkout straight away.">
      <form noValidate className="space-y-3" onSubmit={handleSubmit((d) => { updateSettings(d); toast.success('Delivery and stock settings saved') })}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Delivery charge (৳)" error={errors.deliveryCharge?.message} htmlFor="s-dc"><Input id="s-dc" type="number" inputMode="decimal" min="0" invalid={!!errors.deliveryCharge} {...register('deliveryCharge')} /></Field>
          <Field label="Free delivery above (৳)" error={errors.freeDeliveryAbove?.message} htmlFor="s-fd"><Input id="s-fd" type="number" inputMode="decimal" min="0" invalid={!!errors.freeDeliveryAbove} {...register('freeDeliveryAbove')} /></Field>
        </div>
        <Field label="Default minimum stock for new products" error={errors.lowStockThreshold?.message} hint="Each product keeps its own minimum level once created." htmlFor="s-low"><Input id="s-low" type="number" inputMode="numeric" min="0" invalid={!!errors.lowStockThreshold} {...register('lowStockThreshold')} /></Field>
        <Button type="submit" disabled={!isDirty}>Save</Button>
      </form>
    </Section>
  )
}

const NOTIFY = [['orders', 'New online orders'], ['prescriptions', 'Prescriptions awaiting review'], ['lowStock', 'Low-stock items'], ['expiry', 'Expiring and expired batches']]

function NotifyCard() {
  const { settings, updateSettings } = useDemoStore()
  const n = settings.notify || {}
  return (
    <Section title="Notification preferences" subtitle="Controls what appears in the bell menu at the top.">
      <ul className="divide-y divide-border rounded-lg border border-border">
        {NOTIFY.map(([k, label]) => (
          <li key={k}>
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-3 text-sm font-semibold">
              {label}
              <input type="checkbox" checked={n[k] !== false} onChange={(e) => { updateSettings({ notify: { ...n, [k]: e.target.checked } }); toast.success('Preference saved') }} className="h-5 w-5 accent-[#176B50]" />
            </label>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function LanguageCard() {
  const { settings, updateSettings } = useDemoStore()
  return (
    <Section title="Language" subtitle="Navigation menus switch between English and Bangla. Other text stays in English in this demo.">
      <Field label="Interface language" htmlFor="s-lang">
        <Select id="s-lang" value={settings.language || 'en'} onChange={(e) => { updateSettings({ language: e.target.value }); toast.success(e.target.value === 'bn' ? 'ভাষা বাংলা করা হয়েছে' : 'Language set to English') }}>
          {LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </Field>
    </Section>
  )
}

function ResetCard() {
  const resetDemo = useDemoStore((s) => s.resetDemo)
  const [ask, setAsk] = useState(false)
  return (
    <Section title="Demo data" subtitle="Everything in this demo lives in your browser's LocalStorage.">
      <p className="text-sm text-muted-foreground">Reset restores the original sample products, batches, sales, orders, expenses and settings, and empties the cart and wishlist.</p>
      <Button variant="outline" className="text-destructive" onClick={() => setAsk(true)}><RotateCcw className="h-4 w-4" />Reset demo data</Button>
      <ConfirmDialog open={ask} onOpenChange={setAsk} danger title="Reset all demo data?" confirmLabel="Reset" message="Every change you made (products, purchases, sales, orders, settings) will be replaced with the original sample data. This cannot be undone." onConfirm={() => { resetDemo(); toast.success('Demo data restored') }} />
    </Section>
  )
}

export default function Settings() {
  return (
    <div className="space-y-4">
      <PageHeader title="Settings" subtitle="Pharmacy details and demo preferences." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4"><ProfileCard /><InvoiceCard /></div>
        <div className="space-y-4"><DeliveryCard /><NotifyCard /><LanguageCard /><ResetCard /></div>
      </div>
    </div>
  )
}
