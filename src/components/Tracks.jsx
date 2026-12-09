import { Check } from 'lucide-react'
import { formatDateTime } from '@/utils/date'
import { cn } from '@/lib/utils'

function Steps({ steps, current, allDone }) {
  return (
    <ol className="space-y-0">
      {steps.map((s, i) => {
        const done = allDone ? true : i < current
        const now = !allDone && i === current
        return (
          <li key={s.label} className="relative flex gap-3 pb-4 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden className={cn('absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5', done ? 'bg-primary' : 'bg-border')} />}
            <span className={cn('relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold', done ? 'bg-primary text-white' : now ? 'bg-mint text-primary-dark ring-2 ring-primary' : 'bg-muted text-muted-foreground')}>
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <div className="pt-0.5">
              <p className={cn('text-sm font-semibold', !done && !now && 'text-muted-foreground')}>{s.label}</p>
              {s.sub && <p className="text-xs text-muted-foreground">{s.sub}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

const RX_STEPS = ['Uploaded', 'Awaiting pharmacist review', 'Reviewed', 'Confirmation required', 'Ready for processing']
const RX_INDEX = { 'awaiting-review': 1, clarification: 1, reviewed: 2, 'confirmation-required': 3, ready: 4 }

/** Prescription workflow. Nothing here is ever approved automatically. */
export function RxTrack({ status }) {
  const cur = RX_INDEX[status] ?? 1
  return (
    <div>
      <Steps steps={RX_STEPS.map((label) => ({ label }))} current={cur} allDone={status === 'ready'} />
      {status === 'clarification' && (
        <p className="mt-3 rounded-md bg-warning/10 p-2.5 text-xs">The pharmacist asked for more information. Please check the note and contact the pharmacy.</p>
      )}
    </div>
  )
}

const FLOW = ['pending', 'confirmed', 'processing', 'ready', 'delivered']
const FLOW_LABEL = { pending: 'Order placed', confirmed: 'Confirmed', processing: 'Processing', ready: 'Ready for delivery', delivered: 'Delivered', cancelled: 'Cancelled' }

export function OrderTrack({ order }) {
  const at = (st) => order.timeline.find((t) => t.status === st)?.at
  if (order.status === 'cancelled') {
    return <Steps steps={[{ label: FLOW_LABEL.pending, sub: formatDateTime(at('pending')) }, { label: 'Cancelled', sub: formatDateTime(at('cancelled')) }]} current={1} />
  }
  const cur = FLOW.indexOf(order.status)
  return (
    <Steps
      steps={FLOW.map((st) => ({ label: FLOW_LABEL[st], sub: at(st) ? formatDateTime(at(st)) : '' }))}
      current={cur}
      allDone={order.status === 'delivered'}
    />
  )
}
