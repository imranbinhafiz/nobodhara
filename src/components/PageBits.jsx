import { Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-extrabold md:text-2xl">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card/50 px-4 py-12 text-center">
      <Icon className="mx-auto h-8 w-8 text-muted-foreground" />
      <p className="mt-2 font-bold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** Pill tabs, horizontally scrollable on phones. items: [[value, label, count?]] */
export function Tabs({ value, onChange, items }) {
  return (
    <div role="tablist" className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1">
      {items.map(([v, label, count]) => (
        <button
          key={v}
          role="tab"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={cn(
            'h-9 shrink-0 rounded-md px-3 text-sm font-semibold transition-colors',
            value === v ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground ring-1 ring-inset ring-border hover:bg-muted',
          )}
        >
          {label}
          {count !== undefined && <span className={cn('ml-1.5 text-xs', value === v ? 'text-white/80' : 'text-muted-foreground')}>{count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Card({ className, children, ...rest }) {
  return <section className={cn('rounded-lg border border-border bg-card shadow-soft', className)} {...rest}>{children}</section>
}

export function CardHeader({ title, action, subtitle }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
      <div><h2 className="font-bold">{title}</h2>{subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}</div>
      {action}
    </div>
  )
}

/** Horizontally scrollable table wrapper so wide tables never break mobile layouts. */
export function DataTable({ columns, rows, rowKey = (r) => r.id, onRowClick, empty }) {
  if (!rows.length) return empty || null
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
            {columns.map((c) => <th key={c.key} scope="col" className={cn('px-4 py-2.5 font-semibold', c.align === 'right' && 'text-right')}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr
              key={rowKey(r)}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              className={cn(onRowClick && 'cursor-pointer hover:bg-muted/50')}
            >
              {columns.map((c) => <td key={c.key} className={cn('px-4 py-3 align-middle', c.align === 'right' && 'text-right', c.className)}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
