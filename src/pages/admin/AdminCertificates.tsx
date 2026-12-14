import { useMemo, useState, type FormEvent } from 'react'
import { Eye, Plus, Search } from 'lucide-react'
import { z } from 'zod'
import { useToast } from '../../context/ToastContext'
import { usePortfolio } from '../../context/PortfolioContext'
import { errMsg, useRows } from '../../hooks/useRows'
import { removeFile, uploadFile } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import type { Certificate } from '../../lib/types'
import { validate } from '../../lib/validators'
import { Card, FileInput, PageHeader, RowActions, Toggle } from '../../components/admin/parts'
import { CertPreview, CertThumb } from '../../components/sections/Certificates'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog, Dialog } from '../../components/ui/Dialog'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Field } from '../../components/ui/Field'

const schema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(200),
  issuer: z.string().trim().min(1, 'Enter the issuing organization').max(200),
  issue_date: z.preprocess((v) => (v === '' ? null : v), z.string().nullable()),
  category: z.string().trim().min(1, 'Enter a category').max(60),
  description: z.string().trim().max(2000, 'Keep the description under 2000 characters'),
})

const blank = { title: '', issuer: '', issue_date: '', category: 'General', description: '', is_published: true }

export default function AdminCertificates() {
  const { rows, loading, error, reload } = useRows<Certificate>('certificates', { column: 'issue_date', ascending: false })
  const { reload: reloadSite } = usePortfolio()
  const toast = useToast()
  const [editing, setEditing] = useState<Certificate | 'new' | null>(null)
  const [f, setF] = useState(blank)
  const [file, setFile] = useState<File | null>(null)
  const [thumb, setThumb] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState<Certificate | null>(null)
  const [preview, setPreview] = useState<Certificate | null>(null)
  const [q, setQ] = useState('')

  const cats = useMemo(() => Array.from(new Set(rows.map((r) => r.category))), [rows])
  const list = rows.filter((r) => !q.trim() || [r.title, r.issuer, r.category].some((s) => s.toLowerCase().includes(q.trim().toLowerCase())))
  const done = async () => { await reload(); await reloadSite() }

  const open = (c: Certificate | 'new') => {
    setEditing(c); setFile(null); setThumb(null); setErrors({})
    setF(c === 'new' ? blank : { title: c.title, issuer: c.issuer, issue_date: c.issue_date ?? '', category: c.category, description: c.description, is_published: c.is_published })
  }
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(schema, f)
    const errs: Record<string, string> = v.ok ? {} : v.errors
    if (editing === 'new' && !file) errs.file = 'Choose a certificate image or PDF'
    if (!v.ok || Object.keys(errs).length) return setErrors(errs)
    setErrors({})
    setBusy(true)
    const uploaded: { bucket: 'certificates'; path: string }[] = []
    try {
      const payload: Record<string, unknown> = { ...v.data, is_published: f.is_published }
      const prev = editing === 'new' ? null : (editing as Certificate)
      const oldFile = prev && file ? prev.file_path : null
      const oldThumb = prev && thumb ? prev.thumbnail_path : null
      if (file) {
        const up = await uploadFile('certificates', file, 'files')
        uploaded.push({ bucket: 'certificates', path: up.path })
        Object.assign(payload, { file_url: up.url, file_path: up.path, file_type: up.type })
      }
      if (thumb) {
        const up = await uploadFile('certificates', thumb, 'thumbs')
        uploaded.push({ bucket: 'certificates', path: up.path })
        Object.assign(payload, { thumbnail_url: up.url, thumbnail_path: up.path })
      }
      const { error } = prev ? await supabase.from('certificates').update(payload).eq('id', prev.id) : await supabase.from('certificates').insert(payload)
      if (error) throw error
      await removeFile('certificates', oldFile)
      await removeFile('certificates', oldThumb)
      toast.success(prev ? 'Certificate updated.' : 'Certificate added.')
      setEditing(null)
      await done()
    } catch (err) {
      await Promise.all(uploaded.map((u) => removeFile(u.bucket, u.path)))
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!del) return
    setBusy(true)
    const { error } = await supabase.from('certificates').delete().eq('id', del.id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    await removeFile('certificates', del.file_path)
    await removeFile('certificates', del.thumbnail_path)
    toast.success('Certificate deleted.')
    setDel(null)
    await done()
  }

  return (
    <>
      <PageHeader title="Certificates" description="Upload JPG, PNG or PDF certificates. Visitors can filter, search, view and download them." action={<Button onClick={() => open('new')} icon={<Plus className="h-4 w-4" />}>Add certificate</Button>} />

      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : loading ? <Skeleton className="h-48" /> : rows.length === 0 ? (
        <EmptyState title="No certificates yet" hint="Upload your first certificate." action={<Button onClick={() => open('new')}>Add certificate</Button>} />
      ) : (
        <>
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input className="field pl-10" type="search" placeholder="Search certificates" aria-label="Search certificates" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {list.length === 0 ? <EmptyState title="No matches" /> : (
            <Card className="divide-y divide-line">
              {list.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center gap-4 p-4">
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-md border border-line"><CertThumb c={c} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.title}</p>
                    <p className="truncate text-xs text-muted">{c.issuer} · {c.category} · {c.file_type.toUpperCase()}{!c.is_published && ' · Hidden'}</p>
                  </div>
                  <button onClick={() => setPreview(c)} aria-label={`Preview ${c.title}`} className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-fg/10 hover:text-fg"><Eye className="h-4 w-4" /></button>
                  <RowActions label={c.title} onEdit={() => open(c)} onDelete={() => setDel(c)} />
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      <Dialog open={!!editing} title={editing === 'new' ? 'Add certificate' : 'Edit certificate'} onClose={() => !busy && setEditing(null)} wide>
        <form onSubmit={save} noValidate className="space-y-4">
          <FileInput bucket="certificates" label="Certificate file" required={editing === 'new'} currentUrl={editing && editing !== 'new' ? editing.file_url : null} currentType={editing && editing !== 'new' ? editing.file_type : undefined} file={file} onChange={setFile} error={errors.file} />
          <FileInput bucket="project-images" label="Custom thumbnail (optional)" currentUrl={editing && editing !== 'new' ? editing.thumbnail_url : null} file={thumb} onChange={setThumb} />
          <Field label="Title" required error={errors.title}><input className="field" value={f.title} onChange={set('title')} maxLength={200} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Issuing organization" required error={errors.issuer}><input className="field" value={f.issuer} onChange={set('issuer')} maxLength={200} /></Field>
            <Field label="Issue date" error={errors.issue_date}><input className="field" type="date" value={f.issue_date} onChange={set('issue_date')} /></Field>
          </div>
          <Field label="Category" required error={errors.category} hint="Pick an existing category or type a new one.">
            <input className="field" list="cert-cats" value={f.category} onChange={set('category')} maxLength={60} />
          </Field>
          <datalist id="cert-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
          <Field label="Description" error={errors.description}><textarea className="field min-h-24" value={f.description} onChange={set('description')} maxLength={2000} /></Field>
          <div className="rounded-lg border border-line px-4"><Toggle label="Published" hint="Unpublished certificates are hidden from visitors." checked={f.is_published} onChange={(v) => setF((s) => ({ ...s, is_published: v }))} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button>
            <Button type="submit" loading={busy}>Save certificate</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={!!preview} title={preview?.title ?? ''} onClose={() => setPreview(null)} wide>{preview && <CertPreview c={preview} />}</Dialog>
      <ConfirmDialog open={!!del} title="Delete certificate?" message={`"${del?.title}" and its uploaded files will be permanently removed.`} loading={busy} onConfirm={() => void remove()} onCancel={() => setDel(null)} />
    </>
  )
}
