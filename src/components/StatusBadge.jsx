import { cn } from '@/lib/utils'

const tones = {
  green: 'bg-mint text-primary-dark',
  amber: 'bg-warning/15 text-[#8a5a10]',
  red: 'bg-destructive/10 text-[#a33b3b]',
  grey: 'bg-muted text-muted-foreground',
  blue: 'bg-[#e8eff7] text-[#2f527a]',
}

// status -> [label, tone]
export const STATUS = {
  // online orders
  pending: ['Pending', 'amber'],
  confirmed: ['Confirmed', 'blue'],
  processing: ['Processing', 'blue'],
  ready: ['Ready', 'green'],
  delivered: ['Delivered', 'green'],
  cancelled: ['Cancelled', 'red'],
  // prescriptions
  'awaiting-review': ['Awaiting pharmacist review', 'amber'],
  reviewed: ['Reviewed', 'blue'],
  clarification: ['Clarification requested', 'red'],
  'confirmation-required': ['Confirmation required', 'amber'],
  // batches
  'in-stock': ['In stock', 'green'],
  low: ['Low stock', 'amber'],
  'near-expiry': ['Near expiry', 'amber'],
  expired: ['Expired', 'red'],
  out: ['Out of stock', 'red'],
  // payments
  paid: ['Paid', 'green'],
  partial: ['Partial', 'amber'],
  unpaid: ['Unpaid', 'red'],
  refunded: ['Refunded', 'grey'],
  active: ['Active', 'green'],
  inactive: ['Inactive', 'grey'],
}

/** Order status label that reads better for customers. */
export const ORDER_LABEL = { ready: 'Ready for delivery' }

export default function StatusBadge({ status, label, className }) {
  const [text, tone] = STATUS[status] || [status, 'grey']
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold', tones[tone], className)}>
      {label || text}
    </span>
  )
}
