import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, FileText, Pencil, Trash2, Upload, X } from 'lucide-react'
import { RULES, validateFile, type Bucket } from '../../lib/storage'
import { Button } from '../ui/Button'

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</div>
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex h-6 w-11 shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="absolute inset-0 rounded-full bg-fg/15 transition peer-checked:bg-cyan peer-focus-visible:ring-2 peer-focus-visible:ring-cyan peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

interface RowActionsProps {
  index?: number
  count?: number
  onMove?: (dir: -1 | 1) => void
  onEdit?: () => void
  onDelete?: () => void
  label: string
}
export function RowActions({ index = 0, count = 0, onMove, onEdit, onDelete, label }: RowActionsProps) {
  const b = 'grid h-8 w-8 place-items-center rounded-md text-muted transition hover:bg-fg/10 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent'
  return (
    <div className="flex items-center gap-0.5">
      {onMove && (
        <>
          <button className={b} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`}><ArrowUp className="h-4 w-4" /></button>
          <button className={b} disabled={index >= count - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`}><ArrowDown className="h-4 w-4" /></button>
        </>
      )}
      {onEdit && <button className={b} onClick={onEdit} aria-label={`Edit ${label}`}><Pencil className="h-4 w-4" /></button>}
      {onDelete && <button className={`${b} hover:!text-danger`} onClick={onDelete} aria-label={`Delete ${label}`}><Trash2 className="h-4 w-4" /></button>}
    </div>
  )
}

interface FileInputProps {
  bucket: Bucket
  label: string
  /** Already-stored file (shown until a new one is chosen). */
  currentUrl?: string | null
  currentType?: 'image' | 'pdf'
  file: File | null
  onChange: (f: File | null) => void
  error?: string
  required?: boolean
}

/** Validated file picker with preview. Never uploads by itself; the parent uploads on save. */
export function FileInput({ bucket, label, currentUrl, currentType, file, onChange, error, required }: FileInputProps) {
  const ref = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) { setPreview(null); return }
    const u = URL.createObjectURL(file)
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  const pick = (f: File | undefined) => {
    if (!f) return
    const problem = validateFile(bucket, f)
    setLocalError(problem)
    if (!problem) onChange(f)
    if (ref.current) ref.current.value = ''
  }

  const isPdf = file ? file.type === 'application/pdf' : currentType === 'pdf'
  const shown = preview ?? currentUrl ?? null
  const msg = localError ?? error

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">
        {label}
        {required && <span className="text-danger" aria-hidden> *</span>}
      </p>
      <div className="flex items-center gap-4 rounded-lg border border-dashed border-line p-3">
        <div className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-bg">
          {shown && !isPdf ? <img src={shown} alt="" className="h-full w-full object-cover" /> : shown && isPdf ? <FileText className="h-6 w-6 text-muted" aria-hidden /> : <Upload className="h-5 w-5 text-muted" aria-hidden />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm">{file ? file.name : currentUrl ? 'Current file' : 'No file selected'}</p>
          <p className="text-xs text-muted">{RULES[bucket].label}</p>
          <div className="mt-2 flex gap-2">
            <Button small variant="ghost" onClick={() => ref.current?.click()}>{currentUrl || file ? 'Replace' : 'Choose file'}</Button>
            {file && <Button small variant="ghost" onClick={() => { onChange(null); setLocalError(null) }} icon={<X className="h-3.5 w-3.5" />}>Undo</Button>}
          </div>
        </div>
        <input ref={ref} type="file" accept={RULES[bucket].mimes.join(',')} className="sr-only" tabIndex={-1} aria-label={label} onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {msg && <p role="alert" className="mt-1 text-xs text-danger">{msg}</p>}
    </div>
  )
}

/** Splits comma/newline separated text into a clean, de-duplicated list. */
export function toList(text: string): string[] {
  return Array.from(new Set(text.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)))
}
