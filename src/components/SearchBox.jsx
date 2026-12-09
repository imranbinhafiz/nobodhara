import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Search input used at the top of admin tables. */
export default function SearchBox({ value, onChange, placeholder = 'Search…', label = 'Search', className }) {
  return (
    <div className={cn('flex h-11 items-center gap-2 rounded-md border border-border bg-card px-3 focus-within:border-primary', className)}>
      <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
      <input
        type="search" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="h-full w-full bg-transparent outline-none"
      />
    </div>
  )
}

/** Small summary tile used above admin tables. */
export function Stat({ label, value, hint, tone }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-soft">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className={cn('mt-0.5 text-base font-extrabold md:text-lg', tone === 'warn' ? 'text-[#a8650a]' : 'text-primary-dark')}>{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
