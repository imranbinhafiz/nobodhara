import { useEffect, useRef, useState } from 'react'
import { UploadCloud, FileText, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from './Button'
import { cn } from '@/lib/utils'

const OK = /^(image\/(jpeg|png|webp)|application\/pdf)$/
const MAX = 8 * 1024 * 1024

/** Drag-and-drop / tap-to-choose prescription picker. The file never leaves the browser. */
export default function RxDropzone({ file, onChange, error }) {
  const [drag, setDrag] = useState(false)
  const [preview, setPreview] = useState(null)
  const ref = useRef(null)

  useEffect(() => {
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file)
      setPreview(url)
      return () => URL.revokeObjectURL(url)
    }
    setPreview(null)
  }, [file])

  const pick = (f) => {
    if (!f) return
    if (!OK.test(f.type)) return toast.error('Please choose a JPG, PNG, WebP or PDF file.')
    if (f.size > MAX) return toast.error('That file is larger than 8 MB.')
    onChange(f)
  }

  return (
    <div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" tabIndex={-1} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      {!file ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]) }}
          className={cn('rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors', drag ? 'border-primary bg-mint' : 'border-border bg-card', error && 'border-destructive')}
        >
          <UploadCloud className="mx-auto h-8 w-8 text-primary" />
          <p className="mt-2 font-bold">Drag a prescription here</p>
          <p className="text-sm text-muted-foreground">or choose a photo or PDF (up to 8 MB)</p>
          <Button type="button" variant="soft" size="lg" className="mt-4 w-full sm:w-auto" onClick={() => ref.current?.click()}>Choose file</Button>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-mint">
            {preview ? <img src={preview} alt="Prescription preview" className="h-full w-full object-cover" /> : <FileText className="h-7 w-7 text-primary" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{file.name}</p>
            <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB · ready to submit</p>
          </div>
          <button type="button" aria-label="Remove file" onClick={() => onChange(null)} className="tap flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"><X className="h-5 w-5" /></button>
        </div>
      )}
      {error && <p role="alert" className="mt-1 text-xs font-semibold text-destructive">{error}</p>}
      <p className="mt-2 text-xs text-muted-foreground">Demo: your file stays in this browser and is not uploaded anywhere.</p>
    </div>
  )
}
