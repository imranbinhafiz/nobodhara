import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/lib/utils'

/**
 * Accessible dialog. variant="drawer" slides in from the right (full width on phones),
 * variant="center" is a centred modal that becomes a bottom sheet on phones.
 */
export function Modal({ open, onOpenChange, title, description, children, footer, variant = 'center', wide = false }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            'fixed z-50 flex max-h-dvh flex-col bg-card shadow-lift focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out',
            variant === 'drawer'
              ? cn('inset-y-0 right-0 w-full data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')
              : cn('inset-x-0 bottom-0 max-h-[92dvh] rounded-t-xl data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:data-[state=open]:zoom-in-95', wide ? 'sm:max-w-2xl' : 'sm:max-w-md'),
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-extrabold">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="text-sm text-muted-foreground">{description}</Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{title}</Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <button aria-label="Close" className="tap -mr-2 flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted"><X className="h-5 w-5" /></button>
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
          {footer && <div className="pb-safe border-t border-border bg-card px-4 pt-3">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Confirmation dialog for destructive actions. */
export function ConfirmDialog({ open, onOpenChange, title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      footer={
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'default'} className="flex-1" onClick={() => { onConfirm(); onOpenChange(false) }}>{confirmLabel}</Button>
        </div>
      }
    >
      <p className="text-sm text-muted-foreground">{message}</p>
    </Modal>
  )
}
