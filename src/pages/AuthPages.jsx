import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Info } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input } from '@/components/Field'
import { LogoMark } from '@/components/Logo'
import { useDemoStore } from '@/store/useDemoStore'

const phone = z.string().trim().refine((v) => /^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid Bangladeshi mobile number')

const Shell = ({ title, sub, children }) => (
  <div className="container max-w-md py-8 md:py-14">
    <div className="rounded-lg border border-border bg-card p-5 shadow-soft md:p-7">
      <LogoMark className="h-10 w-10" />
      <h1 className="mt-3 text-2xl font-extrabold">{title}</h1>
      <p className="text-sm text-muted-foreground">{sub}</p>
      <p className="mt-4 flex gap-2 rounded-md bg-mint p-2.5 text-xs text-primary-dark"><Info className="mt-0.5 h-4 w-4 shrink-0" />Demo only. There is no real authentication; your details stay in this browser.</p>
      {children}
    </div>
  </div>
)

export function LoginPage() {
  const navigate = useNavigate()
  const login = useDemoStore((s) => s.login)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(z.object({ id: z.string().trim().min(3, 'Enter your email or phone'), password: z.string().min(4, 'Enter at least 4 characters') })),
    defaultValues: { id: 'demo@nobodhara.example', password: 'demo1234' },
  })
  const go = () => { login(); toast.success('Signed in as the demo customer'); navigate('/account') }
  return (
    <Shell title="Sign in" sub="Welcome back to Nobodhara.">
      <form onSubmit={handleSubmit(go)} noValidate className="mt-4 space-y-3">
        <Field label="Email or phone" error={errors.id?.message} htmlFor="id"><Input id="id" autoComplete="username" invalid={!!errors.id} {...register('id')} /></Field>
        <Field label="Password" error={errors.password?.message} htmlFor="pw"><Input id="pw" type="password" autoComplete="current-password" invalid={!!errors.password} {...register('password')} /></Field>
        <Button type="submit" size="lg" className="w-full">Sign in</Button>
        <Button type="button" variant="soft" size="lg" className="w-full" onClick={go}>Continue as demo customer</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">New here? <Link to="/register" className="font-bold text-primary">Create an account</Link></p>
    </Shell>
  )
}

export function RegisterPage() {
  const navigate = useNavigate()
  const registerUser = useDemoStore((s) => s.register)
  const schema = z.object({
    name: z.string().trim().min(2, 'Please enter your full name'),
    phone,
    email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
    password: z.string().min(6, 'Use at least 6 characters'),
  })
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', phone: '', email: '', password: '' } })
  const submit = ({ name, phone: ph, email }) => { registerUser({ name, phone: ph, email }); toast.success('Demo account created'); navigate('/account') }
  return (
    <Shell title="Create an account" sub="Save addresses and track your orders.">
      <form onSubmit={handleSubmit(submit)} noValidate className="mt-4 space-y-3">
        <Field label="Full name" required error={errors.name?.message} htmlFor="r-name"><Input id="r-name" autoComplete="name" invalid={!!errors.name} {...register('name')} /></Field>
        <Field label="Phone number" required error={errors.phone?.message} htmlFor="r-phone"><Input id="r-phone" type="tel" inputMode="tel" placeholder="+880 1XXX-XXXXXX" invalid={!!errors.phone} {...register('phone')} /></Field>
        <Field label="Email (optional)" error={errors.email?.message} htmlFor="r-email"><Input id="r-email" type="email" autoComplete="email" invalid={!!errors.email} {...register('email')} /></Field>
        <Field label="Password" required error={errors.password?.message} hint="Demo only: not stored" htmlFor="r-pw"><Input id="r-pw" type="password" autoComplete="new-password" invalid={!!errors.password} {...register('password')} /></Field>
        <Button type="submit" size="lg" className="w-full">Create account</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">Already registered? <Link to="/login" className="font-bold text-primary">Sign in</Link></p>
    </Shell>
  )
}
