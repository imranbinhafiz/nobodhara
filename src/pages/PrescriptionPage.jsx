import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Textarea } from '@/components/Field'
import RxDropzone from '@/components/RxDropzone'
import StatusBadge from '@/components/StatusBadge'
import { RxTrack } from '@/components/Tracks'
import { useDemoStore } from '@/store/useDemoStore'
import { formatDateTime } from '@/utils/date'

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  phone: z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number'),
  notes: z.string().max(300, 'Please keep this under 300 characters').optional(),
})

export default function PrescriptionPage() {
  const { session, customers, prescriptions, submitPrescription } = useDemoStore()
  const me = session.loggedIn ? customers.find((c) => c.id === session.customerId) : null
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [done, setDone] = useState(null)
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: me?.name || '', phone: me?.phone || '', notes: '' },
  })
  const mine = prescriptions.filter((r) => r.customerId === session.customerId && !r.orderId)
  const live = done && prescriptions.find((r) => r.id === done)

  const submit = (data) => {
    if (!file) return setFileError('Please choose your prescription file.')
    const rx = submitPrescription({ fileName: file.name, ...data })
    setDone(rx.id)
    setFile(null)
    reset({ name: data.name, phone: data.phone, notes: '' })
    toast.success('Prescription submitted for pharmacist review')
  }

  return (
    <div className="container max-w-4xl py-5 md:py-8">
      <h1 className="text-2xl font-extrabold md:text-3xl">Upload your prescription</h1>
      <p className="mt-1 text-muted-foreground">A pharmacist reviews every prescription before an order is confirmed. Nothing is approved automatically.</p>

      {live && (
        <div className="mt-5 rounded-lg border border-primary/30 bg-mint p-4">
          <p className="flex items-center gap-2 font-extrabold text-primary-dark"><CheckCircle2 className="h-5 w-5" />Submitted as {live.id}</p>
          <p className="mt-1 text-sm">We have received your prescription. The pharmacy team will contact you after review. This is a demo, so no real pharmacist is involved.</p>
        </div>
      )}

      <div className="mt-5 grid gap-6 md:grid-cols-[1fr_300px]">
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
          <RxDropzone file={file} onChange={(f) => { setFile(f); setFileError('') }} error={fileError} />
          <div className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-soft">
            <Field label="Your name" required error={errors.name?.message} htmlFor="rx-name"><Input id="rx-name" autoComplete="name" invalid={!!errors.name} {...register('name')} /></Field>
            <Field label="Phone number" required error={errors.phone?.message} htmlFor="rx-phone"><Input id="rx-phone" type="tel" inputMode="tel" placeholder="+880 1XXX-XXXXXX" invalid={!!errors.phone} {...register('phone')} /></Field>
            <Field label="Additional instructions (optional)" error={errors.notes?.message} htmlFor="rx-notes"><Textarea id="rx-notes" rows={3} placeholder="Anything the pharmacist should know" {...register('notes')} /></Field>
          </div>
          <Button type="submit" size="lg" className="w-full">Submit prescription</Button>
        </form>

        <aside className="h-fit rounded-lg border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 font-extrabold">What happens next</h2>
          <RxTrack status={live?.status || 'awaiting-review'} />
        </aside>
      </div>

      {mine.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-extrabold">Your uploads</h2>
          <ul className="space-y-2">
            {mine.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3 shadow-soft">
                <div className="min-w-0"><p className="font-bold">{r.id}</p><p className="truncate text-xs text-muted-foreground">{r.fileName} · {formatDateTime(r.createdAt)}</p>{r.note && <p className="mt-1 text-xs">Pharmacist note: {r.note}</p>}</div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-8 text-sm text-muted-foreground">Prefer to order products first? <Link to="/products" className="font-bold text-primary">Browse medicines</Link></p>
    </div>
  )
}
