import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Info, Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Select } from '@/components/Field'
import { Modal } from '@/components/Modal'
import { Card, CardHeader, DataTable, PageHeader } from '@/components/PageBits'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { MODULES, ROLES } from '@/data/staff'
import { cn } from '@/lib/utils'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the staff name'),
  role: z.string().min(1, 'Choose a role'),
  phone: z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  active: z.boolean(),
})

function StaffForm({ initial, onDone }) {
  const saveStaff = useDemoStore((s) => s.saveStaff)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: initial?.name || '', role: initial?.role || '', phone: initial?.phone || '', email: initial?.email || '', active: initial?.active ?? true },
  })
  return (
    <form id="staff-form" noValidate className="space-y-3" onSubmit={handleSubmit((d) => { saveStaff({ ...initial, ...d }); toast.success(initial ? 'Staff member updated' : 'Staff member added'); onDone() })}>
      <Field label="Full name" required error={errors.name?.message} htmlFor="st-name"><Input id="st-name" invalid={!!errors.name} {...register('name')} /></Field>
      <Field label="Role" required error={errors.role?.message} htmlFor="st-role"><Select id="st-role" invalid={!!errors.role} {...register('role')}><option value="">Choose…</option>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Phone number" required error={errors.phone?.message} htmlFor="st-phone"><Input id="st-phone" type="tel" inputMode="tel" placeholder="+880 1XXX-XXXXXX" invalid={!!errors.phone} {...register('phone')} /></Field>
        <Field label="Email" error={errors.email?.message} htmlFor="st-email"><Input id="st-email" type="email" invalid={!!errors.email} {...register('email')} /></Field>
      </div>
      <label className="flex min-h-11 items-center gap-3 rounded-md border border-border p-3 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#176B50]" {...register('active')} />Active</label>
    </form>
  )
}

const LEVEL = {
  full: ['Full', 'bg-mint text-primary-dark'],
  view: ['View', 'bg-[#e8eff7] text-[#2f527a]'],
  none: ['—', 'text-muted-foreground'],
}

export default function Staff() {
  const staff = useDemoStore((s) => s.staff) || []
  const [edit, setEdit] = useState(null)
  const [role, setRole] = useState('owner')
  const roleOf = (id) => ROLES.find((r) => r.id === id)
  const sel = roleOf(role)

  return (
    <div className="space-y-4">
      <PageHeader title="Staff & roles" subtitle="Who works here and what each role could access." actions={<Button onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add staff</Button>} />
      <p className="flex items-start gap-2 rounded-md bg-warning/10 p-2.5 text-xs"><Info className="mt-0.5 h-4 w-4 shrink-0" />Simulation only. This frontend demo has no sign-in or server-side access control: every screen is open to whoever uses the demo. A real build would enforce these permissions on the server.</p>

      <Card>
        <CardHeader title="Team" subtitle={`${staff.filter((s) => s.active).length} active`} />
        <DataTable rows={staff} columns={[
          { key: 'n', label: 'Name', render: (s) => <span className="flex items-center gap-2.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-extrabold text-primary-dark">{s.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><span><span className="block font-bold">{s.name}</span><span className="block text-xs text-muted-foreground">{s.email}</span></span></span> },
          { key: 'r', label: 'Role', render: (s) => roleOf(s.role)?.name || s.role },
          { key: 'p', label: 'Phone', render: (s) => s.phone },
          { key: 's', label: 'Status', render: (s) => <StatusBadge status={s.active ? 'active' : 'inactive'} /> },
          { key: 'a', label: '', align: 'right', render: (s) => <button aria-label={`Edit ${s.name}`} onClick={() => setEdit(s)} className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></button> },
        ]} />
      </Card>

      <Card>
        <CardHeader title="Role permissions" subtitle="Example groupings. Select a role to highlight it." />
        <div className="scrollbar-none flex gap-1 overflow-x-auto px-4 pt-3" role="tablist" aria-label="Roles">
          {ROLES.map((r) => (
            <button key={r.id} role="tab" aria-selected={role === r.id} onClick={() => setRole(r.id)} className={cn('h-9 shrink-0 rounded-md px-3 text-sm font-semibold', role === r.id ? 'bg-primary text-white' : 'bg-card text-muted-foreground ring-1 ring-inset ring-border hover:bg-muted')}>{r.name}</button>
          ))}
        </div>
        <p className="px-4 pt-2 text-sm text-muted-foreground">{sel.blurb}</p>
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground"><th scope="col" className="py-2 pr-3 font-semibold">Area</th>{ROLES.map((r) => <th key={r.id} scope="col" className={cn('px-2 py-2 text-center font-semibold', r.id === role && 'text-primary')}>{r.name}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {MODULES.map(([label, perms]) => (
                <tr key={label}>
                  <th scope="row" className="py-2.5 pr-3 font-semibold">{label}</th>
                  {ROLES.map((r) => { const [t, cls] = LEVEL[perms[r.id]]; return <td key={r.id} className={cn('px-2 py-2 text-center', r.id === role && 'bg-mint/40')}><span className={cn('inline-block min-w-[44px] rounded px-2 py-0.5 text-xs font-bold', cls)}>{t}</span></td> })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? 'Edit staff member' : 'Add staff member'} footer={<Button type="submit" form="staff-form" size="lg" className="w-full">{edit?.id ? 'Save changes' : 'Add staff member'}</Button>}>
        {edit && <StaffForm key={edit.id || 'new'} initial={edit.id ? edit : null} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  )
}
