import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FileText, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/Button'
import { Textarea } from '@/components/Field'
import { ConfirmDialog, Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader, Tabs } from '@/components/PageBits'
import SearchBox, { Stat } from '@/components/SearchBox'
import StatusBadge from '@/components/StatusBadge'
import { RxTrack } from '@/components/Tracks'
import { useDemoStore } from '@/store/useDemoStore'
import { formatDateTime } from '@/utils/date'

const TABS = [['all', 'All'], ['awaiting-review', 'Awaiting review'], ['clarification', 'Clarification'], ['reviewed', 'Reviewed'], ['confirmation-required', 'Confirmation required'], ['ready', 'Ready']]

function Detail({ id }) {
  const { prescriptions, customers, orders, updatePrescription } = useDemoStore()
  const rx = prescriptions.find((r) => r.id === id)
  const [note, setNote] = useState(rx?.note || '')
  const [ask, setAsk] = useState(false)
  if (!rx) return null
  const c = customers.find((x) => x.id === rx.customerId)
  const o = orders.find((x) => x.id === rx.orderId)
  const who = rx.contact?.name || c?.name || 'Unknown'
  const phone = rx.contact?.phone || c?.phone

  const go = (status, needNote = false) => {
    if (needNote && !note.trim()) return toast.error('Write what you need clarified in the pharmacist note first.')
    const res = updatePrescription(rx.id, status, note.trim())
    if (res.error) return toast.error(res.error)
    toast.success('Prescription status updated')
  }

  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-base font-extrabold">{rx.id}</p><p className="text-muted-foreground">Submitted {formatDateTime(rx.createdAt)}</p></div>
        <StatusBadge status={rx.status} />
      </div>

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/50 px-4 py-8 text-center">
        <FileText className="h-10 w-10 text-muted-foreground" />
        <p className="mt-2 break-all font-semibold">{rx.fileName}</p>
        <p className="mt-1 max-w-xs text-xs text-muted-foreground">File preview placeholder. Files chosen in this demo are never uploaded or stored.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</p><p className="font-bold">{who}</p><p className="text-muted-foreground">{phone}</p></div>
        <div className="rounded-lg border border-border p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Linked order</p>{o ? <><p className="font-bold">{o.id}</p><Link className="text-xs font-bold text-primary" to={`/admin/orders?q=${o.id}`}>Open order</Link></> : <p className="text-muted-foreground">Standalone upload</p>}</div>
      </div>
      {rx.customerNote && <p className="rounded-md bg-muted p-2.5"><span className="font-semibold">Customer note:</span> {rx.customerNote}</p>}

      <div><h3 className="mb-2 font-bold">Workflow</h3><RxTrack status={rx.status} /></div>

      <div>
        <label htmlFor="rx-note" className="mb-1 block font-bold">Pharmacist notes</label>
        <Textarea id="rx-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Notes visible to the customer, e.g. what needs clarifying" />
      </div>

      {rx.status !== 'ready' && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="flex gap-2 rounded-md bg-warning/10 p-2.5 text-xs"><ShieldAlert className="h-4 w-4 shrink-0" />Demo record-keeping only. This app has no licensed pharmacist and never approves anything automatically; each step below is a manual action by staff.</p>
          <div className="flex flex-wrap gap-2">
            {rx.status === 'awaiting-review' && <><Button onClick={() => go('reviewed')}>Mark as reviewed</Button><Button variant="outline" onClick={() => go('clarification', true)}>Request clarification</Button></>}
            {rx.status === 'clarification' && <Button onClick={() => go('awaiting-review')}>Return to review queue</Button>}
            {rx.status === 'reviewed' && <Button onClick={() => go('confirmation-required')}>Require customer confirmation</Button>}
            {rx.status === 'confirmation-required' && <Button onClick={() => setAsk(true)}>Mark ready for processing</Button>}
          </div>
        </div>
      )}
      <ConfirmDialog open={ask} onOpenChange={setAsk} title="Mark ready for processing?" confirmLabel="Mark ready" message="Only continue if the customer has confirmed. Linked orders can then be confirmed and processed."
        onConfirm={() => go('ready')} />
    </div>
  )
}

export default function Prescriptions() {
  const [sp] = useSearchParams()
  const { prescriptions, customers } = useDemoStore()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState(sp.get('q') || '')
  const [view, setView] = useState(null)
  const who = (r) => r.contact?.name || customers.find((c) => c.id === r.customerId)?.name || 'Unknown'

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return [...prescriptions]
      .filter((r) => (tab === 'all' || r.status === tab) && (!t || `${r.id} ${who(r)} ${r.fileName} ${r.orderId || ''}`.toLowerCase().includes(t)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [prescriptions, customers, tab, q])
  const count = (s) => prescriptions.filter((r) => r.status === s).length

  return (
    <div className="space-y-4">
      <PageHeader title="Prescriptions" subtitle="Every prescription needs a manual pharmacist review. Nothing is auto-approved." />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <Stat label="Total" value={prescriptions.length} />
        <Stat label="Awaiting review" value={count('awaiting-review')} tone={count('awaiting-review') ? 'warn' : undefined} />
        <Stat label="Need clarification" value={count('clarification')} />
        <Stat label="Ready" value={count('ready')} />
      </div>
      <Tabs value={tab} onChange={setTab} items={TABS.map(([v, l]) => [v, l, v === 'all' ? prescriptions.length : count(v)])} />
      <SearchBox value={q} onChange={setQ} placeholder="Prescription, customer, order…" label="Search prescriptions" className="sm:max-w-sm" />
      <Card>
        <DataTable rows={rows} onRowClick={(r) => setView(r.id)} empty={<EmptyState icon={FileText} title="No prescriptions here" text="Uploads from the storefront and checkout appear in this list." />} columns={[
          { key: 'i', label: 'Prescription', render: (r) => <span className="font-bold">{r.id}</span> },
          { key: 'c', label: 'Customer', render: (r) => who(r) },
          { key: 'd', label: 'Submitted', render: (r) => <span className="text-xs">{formatDateTime(r.createdAt)}</span> },
          { key: 'f', label: 'File', render: (r) => <span className="block max-w-[180px] truncate text-xs text-muted-foreground">{r.fileName}</span> },
          { key: 'o', label: 'Order', render: (r) => r.orderId || <span className="text-muted-foreground">—</span> },
          { key: 's', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]} />
      </Card>
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} variant="drawer" wide title="Prescription review">
        {view && <Detail key={view} id={view} />}
      </Modal>
    </div>
  )
}
