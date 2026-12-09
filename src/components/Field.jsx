import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

const base =
  'h-11 w-full rounded-md border border-border bg-card px-3 text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary disabled:bg-muted disabled:opacity-70'

export const Input = forwardRef(function Input({ className, invalid, ...props }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cn(base, invalid && 'border-destructive', className)} {...props} />
})

export const Select = forwardRef(function Select({ className, invalid, children, ...props }, ref) {
  return (
    <select ref={ref} aria-invalid={invalid || undefined} className={cn(base, 'pr-8', invalid && 'border-destructive', className)} {...props}>
      {children}
    </select>
  )
})

export const Textarea = forwardRef(function Textarea({ className, invalid, ...props }, ref) {
  return <textarea ref={ref} aria-invalid={invalid || undefined} className={cn(base, 'h-auto min-h-[88px] py-2.5', invalid && 'border-destructive', className)} {...props} />
})

/** Label + control + error/hint. Pass the control as children. */
export function Field({ label, error, hint, required, className, children, htmlFor }) {
  return (
    <div className={cn('block', className)}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold">
          {label}
          {required && <span className="text-destructive"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs font-semibold text-destructive">{error}</p>}
    </div>
  )
}
