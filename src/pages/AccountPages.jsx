import { useState } from 'react'
import { Link, NavLink, Outlet, useMatch, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { CheckCircle2, MapPin, Pencil, Plus, Trash2, PackageSearch } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input } from '@/components/Field'
import { Modal, ConfirmDialog } from '@/components/Modal'
import StatusBadge, { ORDER_LABEL } from '@/components/StatusBadge'
import { EmptyState } from '@/components/PageBits'
import { OrderTrack, RxTrack } from '@/components/Tracks'
import { useDemoStore } from '@/store/useDemoStore'
import { formatBDT } from '@/utils/currency'
import { formatDate, formatDateTime } from '@/utils/date'
import { cn } from '@/lib/utils'

const tabs = [['Overview', '/account', true], ['Orders', '/account/orders'], ['Profile', '/account/profile'], ['Addresses', '/account/addresses'], ['Wishlist', '/wishlist']]

export function AccountLayout() {
  const navigate = useNavigate()
  const detail = useMatch('/account/orders/:id')
  const { session, customers, logout, login } = useDemoStore()
  const me = customers.find((c) => c.id === session.customerId)

  // Order confirmation (detail) is viewable right after checkout without signing in.
  if (!session.loggedIn && !detail) {
    return (
      <div className="container max-w-md py-14 text-center">
        <h1 className="text-2xl font-extrabold">Your account</h1>
        <p className="mt-1 text-muted-foreground">Sign in to see orders, addresses and your wishlist. This demo has no real authentication.</p>
        <div className="mt-5 space-y-2">
          <Button size="lg" className="w-full" onClick={login}>Continue as demo customer</Button>
          <Button asChild size="lg" variant="outline" className="w-full"><Link to="/login">Sign in</Link></Button>
          <Button asChild variant="ghost" className="w-full"><Link to="/register">Create an account</Link></Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container py-5 md:py-8">
      {session.loggedIn && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div><h1 className="text-2xl font-extrabold">Hello, {me?.name?.split(' ')[0] || 'there'}</h1><p className="text-xs text-muted-foreground">Demo account, sample data</p></div>
          <Button variant="outline" size="sm" onClick={() => { logout(); navigate('/') }}>Sign out</Button>
        </div>
      )}
      {session.loggedIn && (
        <nav aria-label="Account" className="scrollbar-none -mx-1 mb-5 flex gap-1 overflow-x-auto px-1">
          {tabs.map(([l, to, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('shrink-0 rounded-md px-3 py-2 text-sm font-semibold', isActive ? 'bg-primary text-white' : 'bg-card text-muted-foreground ring-1 ring-inset ring-border')}>{l}</NavLink>
          ))}
        </nav>
      )}
      <Outlet />
    </div>
  )
}

const OrderRow = ({ o }) => (
  <li>
    <Link to={`/account/orders/${o.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-soft hover:shadow-lift">
      <div className="min-w-0">
        <p className="font-bold">{o.id}</p>
        <p className="truncate text-xs text-muted-foreground">{formatDate(o.createdAt)} · {o.items.length} item{o.items.length > 1 ? 's' : ''} · {o.payment}</p>
      </div>
      <div className="text-right"><p className="font-extrabold text-primary-dark">{formatBDT(o.total)}</p><StatusBadge status={o.status} label={ORDER_LABEL[o.status]} /></div>
    </Link>
  </li>
)

export function AccountHome() {
  const { orders, session, wishlist, prescriptions } = useDemoStore()
  const mine = orders.filter((o) => o.customerId === session.customerId)
  const stats = [['Orders', mine.length], ['Wishlist', wishlist.length], ['Prescriptions', prescriptions.filter((r) => r.customerId === session.customerId).length]]
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2">
        {stats.map(([l, n]) => <div key={l} className="rounded-lg border border-border bg-card p-3 text-center shadow-soft"><p className="text-2xl font-extrabold text-primary-dark">{n}</p><p className="text-xs text-muted-foreground">{l}</p></div>)}
      </div>
      <section>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-extrabold">Recent orders</h2><Link to="/account/orders" className="text-sm font-bold text-primary">View all</Link></div>
        {mine.length ? <ul className="space-y-2">{mine.slice(0, 3).map((o) => <OrderRow key={o.id} o={o} />)}</ul>
          : <EmptyState icon={PackageSearch} title="No orders yet" text="Your orders will appear here." action={<Button asChild><Link to="/products">Shop Medicines</Link></Button>} />}
      </section>
    </div>
  )
}

export function OrdersPage() {
  const { orders, session } = useDemoStore()
  const mine = orders.filter((o) => o.customerId === session.customerId)
  return mine.length
    ? <ul className="space-y-2">{mine.map((o) => <OrderRow key={o.id} o={o} />)}</ul>
    : <EmptyState icon={PackageSearch} title="No orders yet" text="Orders you place will show up here with live status." action={<Button asChild><Link to="/products">Shop Medicines</Link></Button>} />
}

export function OrderDetailPage() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const { orders, prescriptions, updateOrderStatus } = useDemoStore()
  const [confirm, setConfirm] = useState(false)
  const o = orders.find((x) => x.id === id)
  if (!o) return <EmptyState title="Order not found" action={<Button asChild><Link to="/account/orders">Back to orders</Link></Button>} />
  const rx = prescriptions.find((r) => r.id === o.prescriptionId)
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {sp.get('placed') && (
        <div className="rounded-lg border border-primary/30 bg-mint p-4">
          <p className="flex items-center gap-2 font-extrabold text-primary-dark"><CheckCircle2 className="h-5 w-5" />Thank you! Your demo order is placed.</p>
          <p className="mt-1 text-sm">{rx ? 'A pharmacist will review your prescription before the order is confirmed.' : 'The pharmacy will confirm your order shortly.'} Status updates made in the Admin Dashboard appear here.</p>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h1 className="text-2xl font-extrabold">{o.id}</h1><p className="text-sm text-muted-foreground">Placed {formatDateTime(o.createdAt)}</p></div>
        <StatusBadge status={o.status} label={ORDER_LABEL[o.status]} />
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_260px]">
        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card shadow-soft">
            <h2 className="border-b border-border px-4 py-3 font-bold">Items</h2>
            <ul className="divide-y divide-border text-sm">
              {o.items.map((i) => <li key={i.productId} className="flex justify-between gap-3 px-4 py-2.5"><span>{i.name} <span className="text-muted-foreground">× {i.qty}</span></span><span className="font-semibold">{formatBDT(i.price * i.qty)}</span></li>)}
            </ul>
            <dl className="space-y-1 border-t border-border px-4 py-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatBDT(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>{o.delivery ? formatBDT(o.delivery) : 'Free'}</dd></div>
              <div className="flex justify-between text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold text-primary-dark">{formatBDT(o.total)}</dd></div>
            </dl>
          </section>
          <section className="rounded-lg border border-border bg-card p-4 text-sm shadow-soft">
            <h2 className="mb-1 font-bold">Delivery</h2>
            <p>{o.address.name} · {o.address.phone}</p>
            <p className="text-muted-foreground">{o.address.address}, {o.address.area}, {o.address.city}</p>
            {o.address.instructions && <p className="mt-1 text-muted-foreground">Note: {o.address.instructions}</p>}
            <p className="mt-2">Payment: <span className="font-semibold">{o.payment}</span> (demo)</p>
          </section>
          {rx && (
            <section className="rounded-lg border border-warning/40 bg-warning/5 p-4 shadow-soft">
              <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-bold">Prescription {rx.id}</h2><StatusBadge status={rx.status} /></div>
              <RxTrack status={rx.status} />
              {rx.note && <p className="mt-3 text-sm">Pharmacist note: {rx.note}</p>}
            </section>
          )}
        </div>
        <aside className="h-fit rounded-lg border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 font-bold">Order progress</h2>
          <OrderTrack order={o} />
          {o.status === 'pending' && <Button variant="outline" className="mt-4 w-full" onClick={() => setConfirm(true)}>Cancel order</Button>}
        </aside>
      </div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Cancel this order?" message="This demo order will be marked as cancelled." confirmLabel="Cancel order" danger onConfirm={() => { updateOrderStatus(o.id, 'cancelled'); toast.success('Order cancelled') }} />
    </div>
  )
}

export function ProfilePage() {
  const { customers, session, saveProfile } = useDemoStore()
  const me = customers.find((c) => c.id === session.customerId)
  const schema = z.object({
    name: z.string().trim().min(2, 'Please enter your name'),
    phone: z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number'),
    email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  })
  const { register, handleSubmit, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: me?.name || '', phone: me?.phone || '', email: me?.email || '' } })
  return (
    <form onSubmit={handleSubmit((d) => { saveProfile(d); toast.success('Profile saved') })} noValidate className="mx-auto max-w-lg space-y-3 rounded-lg border border-border bg-card p-4 shadow-soft">
      <h2 className="text-lg font-extrabold">Profile</h2>
      <Field label="Full name" required error={errors.name?.message} htmlFor="p-name"><Input id="p-name" invalid={!!errors.name} {...register('name')} /></Field>
      <Field label="Phone number" required error={errors.phone?.message} htmlFor="p-phone"><Input id="p-phone" type="tel" invalid={!!errors.phone} {...register('phone')} /></Field>
      <Field label="Email" error={errors.email?.message} htmlFor="p-email"><Input id="p-email" type="email" invalid={!!errors.email} {...register('email')} /></Field>
      <Button type="submit" size="lg" className="w-full" disabled={!isDirty}>Save changes</Button>
    </form>
  )
}

const addrSchema = z.object({
  label: z.string().trim().min(2, 'Give this address a name, e.g. Home'),
  address: z.string().trim().min(6, 'Please enter house and road'),
  area: z.string().trim().min(2, 'Please enter the area'),
  city: z.string().trim().min(2, 'Please enter the city'),
})

function AddressForm({ initial, onDone }) {
  const saveAddress = useDemoStore((s) => s.saveAddress)
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(addrSchema), defaultValues: { label: initial?.label || '', address: initial?.address || '', area: initial?.area || '', city: initial?.city || 'Dhaka' } })
  return (
    <form id="addr-form" noValidate onSubmit={handleSubmit((d) => { saveAddress({ ...initial, ...d }); toast.success('Address saved'); onDone() })} className="space-y-3">
      <Field label="Label" required error={errors.label?.message} htmlFor="a-label"><Input id="a-label" placeholder="Home" invalid={!!errors.label} {...register('label')} /></Field>
      <Field label="House and road" required error={errors.address?.message} htmlFor="a-addr"><Input id="a-addr" invalid={!!errors.address} {...register('address')} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Area" required error={errors.area?.message} htmlFor="a-area"><Input id="a-area" invalid={!!errors.area} {...register('area')} /></Field>
        <Field label="City" required error={errors.city?.message} htmlFor="a-city"><Input id="a-city" invalid={!!errors.city} {...register('city')} /></Field>
      </div>
    </form>
  )
}

export function AddressesPage() {
  const { addresses, deleteAddress } = useDemoStore()
  const [edit, setEdit] = useState(null) // null | {} (new) | address
  const [del, setDel] = useState(null)
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">Saved addresses</h2><Button size="sm" onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add address</Button></div>
      {addresses.length === 0 ? <EmptyState icon={MapPin} title="No saved addresses" text="Add one to speed up checkout." /> : (
        <ul className="space-y-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-soft">
              <div><p className="font-bold">{a.label}</p><p className="text-sm text-muted-foreground">{a.address}, {a.area}, {a.city}</p></div>
              <div className="flex">
                <button aria-label={`Edit ${a.label}`} className="tap flex items-center justify-center text-muted-foreground hover:text-primary" onClick={() => setEdit(a)}><Pencil className="h-4 w-4" /></button>
                <button aria-label={`Delete ${a.label}`} className="tap flex items-center justify-center text-muted-foreground hover:text-destructive" onClick={() => setDel(a)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? 'Edit address' : 'Add address'} footer={<Button type="submit" form="addr-form" size="lg" className="w-full">Save address</Button>}>
        {edit && <AddressForm key={edit.id || 'new'} initial={edit.id ? edit : null} onDone={() => setEdit(null)} />}
      </Modal>
      <ConfirmDialog open={!!del} onOpenChange={(o) => !o && setDel(null)} title="Delete address?" message={`Remove "${del?.label}" from your saved addresses?`} confirmLabel="Delete" danger onConfirm={() => { deleteAddress(del.id); toast.success('Address removed') }} />
    </div>
  )
}
