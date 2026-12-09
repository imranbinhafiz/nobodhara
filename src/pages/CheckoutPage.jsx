import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ShoppingBag, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Select, Textarea } from '@/components/Field'
import RxDropzone from '@/components/RxDropzone'
import { useDemoStore } from '@/store/useDemoStore'
import { unitPrice, cartTotals } from '@/utils/calculations'
import { formatBDT } from '@/utils/currency'
import { cn } from '@/lib/utils'

const PAYMENTS = [
  ['Cash on Delivery', 'Pay when your order arrives'],
  ['bKash', 'Demo option, no payment taken'],
  ['Nagad', 'Demo option, no payment taken'],
  ['Card', 'Demo option, no payment taken'],
]

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name'),
  phone: z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number, e.g. +880 1712-345678'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  address: z.string().trim().min(6, 'Please enter your house and road'),
  area: z.string().trim().min(2, 'Please enter your area'),
  city: z.string().trim().min(2, 'Please enter your city'),
  instructions: z.string().max(240, 'Please keep this under 240 characters').optional(),
  payment: z.enum(['Cash on Delivery', 'bKash', 'Nagad', 'Card']),
})

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { cart, products, settings, session, customers, addresses, placeOrder } = useDemoStore()
  const me = session.loggedIn ? customers.find((c) => c.id === session.customerId) : null
  const [file, setFile] = useState(null)
  const [rxError, setRxError] = useState('')

  const items = cart.map((c) => ({ ...c, p: products.find((p) => p.id === c.productId) })).filter((i) => i.p)
  const totals = cartTotals(items.map((i) => ({ price: unitPrice(i.p), qty: i.qty })), settings)
  const hasRx = items.some((i) => i.p.rx)

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: me?.name || '', phone: me?.phone || '', email: me?.email || '', address: me?.address || '', area: me?.area || '', city: me?.city || 'Dhaka', instructions: '', payment: 'Cash on Delivery' },
  })
  const payment = watch('payment')

  if (!items.length) {
    return (
      <div className="container py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-3 text-xl font-extrabold">Nothing to check out</h1>
        <p className="text-muted-foreground">Your cart is empty.</p>
        <Button asChild size="lg" className="mt-5"><Link to="/products">Shop Medicines</Link></Button>
      </div>
    )
  }

  const submit = (data) => {
    if (hasRx && !file) { setRxError('Please add your prescription to continue.'); return toast.error('A prescription is required for prescription items.') }
    const res = placeOrder({ ...data, rxFileName: file?.name })
    if (res.error) return toast.error(res.error)
    toast.success(`Order ${res.order.id} placed`)
    navigate(`/account/orders/${res.order.id}?placed=1`, { replace: true })
  }

  const useSaved = (id) => {
    const a = addresses.find((x) => x.id === id)
    if (!a) return
    setValue('address', a.address, { shouldValidate: true })
    setValue('area', a.area, { shouldValidate: true })
    setValue('city', a.city, { shouldValidate: true })
  }

  return (
    <div className="container py-5 md:py-8">
      <h1 className="text-2xl font-extrabold md:text-3xl">Checkout</h1>
      <p className="mt-1 text-sm text-muted-foreground">Demo checkout. No real order is created and no payment is taken.</p>

      <form onSubmit={handleSubmit(submit)} noValidate className="mt-5 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <fieldset className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-soft">
            <legend className="px-1 font-extrabold">Contact</legend>
            <Field label="Full name" required error={errors.name?.message} htmlFor="name"><Input id="name" autoComplete="name" invalid={!!errors.name} {...register('name')} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone number" required error={errors.phone?.message} htmlFor="phone"><Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+880 1XXX-XXXXXX" invalid={!!errors.phone} {...register('phone')} /></Field>
              <Field label="Email (optional)" error={errors.email?.message} htmlFor="email"><Input id="email" type="email" autoComplete="email" invalid={!!errors.email} {...register('email')} /></Field>
            </div>
          </fieldset>

          <fieldset className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-soft">
            <legend className="px-1 font-extrabold">Delivery address</legend>
            {session.loggedIn && addresses.length > 0 && (
              <Field label="Use a saved address" htmlFor="saved">
                <Select id="saved" defaultValue="" onChange={(e) => useSaved(e.target.value)}>
                  <option value="">Choose…</option>
                  {addresses.map((a) => <option key={a.id} value={a.id}>{a.label} — {a.address}, {a.area}</option>)}
                </Select>
              </Field>
            )}
            <Field label="House and road" required error={errors.address?.message} htmlFor="address"><Input id="address" autoComplete="street-address" invalid={!!errors.address} {...register('address')} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Area" required error={errors.area?.message} htmlFor="area"><Input id="area" invalid={!!errors.area} {...register('area')} /></Field>
              <Field label="City" required error={errors.city?.message} htmlFor="city"><Input id="city" autoComplete="address-level2" invalid={!!errors.city} {...register('city')} /></Field>
            </div>
            <Field label="Delivery instructions (optional)" error={errors.instructions?.message} htmlFor="instructions"><Textarea id="instructions" rows={2} placeholder="e.g. Call at the gate" {...register('instructions')} /></Field>
          </fieldset>

          {hasRx && (
            <fieldset className="space-y-3 rounded-lg border border-warning/50 bg-warning/5 p-4">
              <legend className="px-1 font-extrabold">Prescription required</legend>
              <p className="flex gap-2 text-sm"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />Your cart has prescription items. A pharmacist reviews your prescription before the order can be confirmed. Nothing is approved automatically.</p>
              <RxDropzone file={file} onChange={(f) => { setFile(f); setRxError('') }} error={rxError} />
            </fieldset>
          )}

          <fieldset className="rounded-lg border border-border bg-card p-4 shadow-soft">
            <legend className="px-1 font-extrabold">Payment method</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {PAYMENTS.map(([v, d]) => (
                <label key={v} className={cn('flex min-h-[56px] cursor-pointer items-center gap-3 rounded-md border p-3', payment === v ? 'border-primary bg-mint' : 'border-border')}>
                  <input type="radio" value={v} className="h-4 w-4 accent-[#176B50]" {...register('payment')} />
                  <span><span className="block text-sm font-bold">{v}</span><span className="block text-xs text-muted-foreground">{d}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <aside className="h-fit rounded-lg border border-border bg-card p-4 shadow-soft lg:sticky lg:top-36">
          <h2 className="font-extrabold">Order summary</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {items.map(({ p, qty }) => (
              <li key={p.id} className="flex justify-between gap-3 py-2">
                <span>{p.brand} {p.strength} <span className="text-muted-foreground">× {qty}</span>{p.rx && <span className="ml-1 text-[11px] font-bold text-[#8a5a10]">Rx</span>}</span>
                <span className="font-semibold">{formatBDT(unitPrice(p) * qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-semibold">{formatBDT(totals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="font-semibold">{totals.delivery ? formatBDT(totals.delivery) : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-border pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold text-primary-dark">{formatBDT(totals.total)}</dd></div>
          </dl>
          <Button type="submit" size="lg" className="mt-4 w-full">Place demo order</Button>
          <Button asChild variant="ghost" className="mt-1 w-full"><Link to="/cart">Back to cart</Link></Button>
        </aside>
      </form>
    </div>
  )
}
