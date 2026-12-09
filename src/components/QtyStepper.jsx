import { Minus, Plus } from 'lucide-react'

export default function QtyStepper({ value, onChange, max = 99, min = 1 }) {
  const btn = 'flex h-11 w-11 items-center justify-center disabled:opacity-40'
  return (
    <div className="inline-flex items-center rounded-md border border-border bg-card" role="group" aria-label="Quantity">
      <button type="button" className={btn} aria-label="Decrease quantity" disabled={value <= min} onClick={() => onChange(value - 1)}><Minus className="h-4 w-4" /></button>
      <span className="min-w-8 text-center font-bold" aria-live="polite">{value}</span>
      <button type="button" className={btn} aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus className="h-4 w-4" /></button>
    </div>
  )
}
