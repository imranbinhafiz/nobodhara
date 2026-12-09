import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Download, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { Button } from '@/components/Button'
import { Field, Input, Select } from '@/components/Field'
import { ConfirmDialog, Modal } from '@/components/Modal'
import { Card, CardHeader, DataTable, EmptyState, PageHeader } from '@/components/PageBits'
import SearchBox, { Stat } from '@/components/SearchBox'
import { useDemoStore } from '@/store/useDemoStore'
import { inRange } from '@/utils/analytics'
import { downloadCSV } from '@/utils/csv'
import { formatBDT } from '@/utils/currency'
import { formatDate, isoDaysFromNow, monthKey } from '@/utils/date'

export const EXPENSE_CATEGORIES = ['Rent', 'Electricity', 'Employee Salary', 'Delivery', 'Utilities', 'Other']
const METHODS = ['Cash', 'Bank Transfer', 'bKash', 'Nagad', 'Card']

const schema = z.object({
  category: z.string().min(1, 'Choose a category'),
  amount: z.coerce.number({ invalid_type_error: 'Enter an amount' }).positive('Amount must be above 0'),
  date: z.string().min(1, 'Enter the date'),
  description: z.string().trim().min(3, 'Add a short description').max(120, 'Keep this under 120 characters'),
  method: z.string().min(1, 'Choose a payment method'),
})

function ExpenseForm({ initial, onDone }) {
  const saveExpense = useDemoStore((s) => s.saveExpense)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { category: initial?.category || '', amount: initial?.amount ?? '', date: initial?.date || isoDaysFromNow(0), description: initial?.description || '', method: initial?.method || 'Cash' },
  })
  return (
    <form id="expense-form" noValidate className="space-y-3" onSubmit={handleSubmit((d) => { saveExpense({ ...initial, ...d }); toast.success(initial ? 'Expense updated' : 'Expense added'); onDone() })}>
      <Field label="Category" required error={errors.category?.message} htmlFor="ex-cat"><Select id="ex-cat" invalid={!!errors.category} {...register('category')}><option value="">Choose…</option>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount (৳)" required error={errors.amount?.message} htmlFor="ex-amt"><Input id="ex-amt" type="number" inputMode="decimal" min="0" invalid={!!errors.amount} {...register('amount')} /></Field>
        <Field label="Date" required error={errors.date?.message} htmlFor="ex-date"><Input id="ex-date" type="date" invalid={!!errors.date} {...register('date')} /></Field>
      </div>
      <Field label="Payment method" required error={errors.method?.message} htmlFor="ex-method"><Select id="ex-method" invalid={!!errors.method} {...register('method')}>{METHODS.map((m) => <option key={m}>{m}</option>)}</Select></Field>
      <Field label="Description" required error={errors.description?.message} htmlFor="ex-desc"><Input id="ex-desc" invalid={!!errors.description} {...register('description')} /></Field>
    </form>
  )
}

export default function Expenses() {
  const [sp, setSp] = useSearchParams()
  const { expenses, deleteExpense } = useDemoStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  useEffect(() => { if (sp.get('new')) { setEdit({}); setSp({}, { replace: true }) } }, [sp, setSp])

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return [...expenses]
      .filter((e) => (!t || `${e.description} ${e.category} ${e.method}`.toLowerCase().includes(t)) && (!cat || e.category === cat) && inRange(e.date, from, to))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [expenses, q, cat, from, to])

  const total = rows.reduce((t, e) => t + e.amount, 0)
  const thisMonth = expenses.filter((e) => monthKey(e.date) === monthKey(new Date())).reduce((t, e) => t + e.amount, 0)
  const byCat = EXPENSE_CATEGORIES.map((c) => ({ c, v: rows.filter((e) => e.category === c).reduce((t, e) => t + e.amount, 0) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v)
  const reset = () => { setQ(''); setCat(''); setFrom(''); setTo('') }
  const exportCsv = () => { downloadCSV('expenses.csv', [['Date', 'Category', 'Description', 'Payment method', 'Amount'], ...rows.map((e) => [e.date, e.category, e.description, e.method, e.amount])]); toast.success('Expenses exported') }

  return (
    <div className="space-y-4">
      <PageHeader title="Expenses" subtitle="Running costs. These reduce the net profit estimate in Reports." actions={<><Button variant="outline" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button><Button onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add expense</Button></>} />
      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="Filtered total" value={formatBDT(total)} hint={`${rows.length} entries`} />
        <Stat label="This month" value={formatBDT(thisMonth)} />
        <Stat label="Top category" value={byCat[0]?.c || '—'} hint={byCat[0] ? formatBDT(byCat[0].v) : undefined} />
      </div>

      {byCat.length > 0 && (
        <Card>
          <CardHeader title="By category" subtitle="Based on the current filters" />
          <ul className="space-y-2.5 p-4">
            {byCat.map(({ c, v }) => (
              <li key={c}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{c}</span><span>{formatBDT(v)}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(3, (v / byCat[0].v) * 100)}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <SearchBox value={q} onChange={setQ} placeholder="Search expenses…" label="Search expenses" />
          <Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
          <Input aria-label="From date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input aria-label="To date" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <Button variant="ghost" onClick={reset}>Clear</Button>
        </div>
      </Card>

      <Card>
        <DataTable rows={rows} empty={<EmptyState icon={Wallet} title="No expenses found" text="Add an expense or clear the filters." action={<Button onClick={() => setEdit({})}>Add expense</Button>} />} columns={[
          { key: 'd', label: 'Date', render: (e) => formatDate(e.date) },
          { key: 'c', label: 'Category', render: (e) => <span className="font-bold">{e.category}</span> },
          { key: 'x', label: 'Description', render: (e) => <span className="text-muted-foreground">{e.description}</span> },
          { key: 'm', label: 'Method', render: (e) => e.method },
          { key: 'a', label: 'Amount', align: 'right', render: (e) => <span className="font-semibold">{formatBDT(e.amount)}</span> },
          { key: 'z', label: '', align: 'right', render: (e) => (
            <div className="flex justify-end">
              <button aria-label={`Edit ${e.category} expense`} onClick={() => setEdit(e)} className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></button>
              <button aria-label={`Delete ${e.category} expense`} onClick={() => setDel(e)} className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
          ) },
        ]} />
      </Card>

      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? 'Edit expense' : 'Add expense'} footer={<Button type="submit" form="expense-form" size="lg" className="w-full">{edit?.id ? 'Save changes' : 'Add expense'}</Button>}>
        {edit && <ExpenseForm key={edit.id || 'new'} initial={edit.id ? edit : null} onDone={() => setEdit(null)} />}
      </Modal>
      <ConfirmDialog open={!!del} onOpenChange={(o) => !o && setDel(null)} danger title="Delete expense?" confirmLabel="Delete" message={`${del?.category} · ${del ? formatBDT(del.amount) : ''} on ${del ? formatDate(del.date) : ''} will be removed and the profit estimate will change.`} onConfirm={() => { deleteExpense(del.id); toast.success('Expense deleted') }} />
    </div>
  )
}
