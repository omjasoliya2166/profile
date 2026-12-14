import { useState, type FormEvent } from 'react'
import { Plus, Star } from 'lucide-react'
import { z } from 'zod'
import { useToast } from '../../context/ToastContext'
import { usePortfolio } from '../../context/PortfolioContext'
import { errMsg, moveItem, nextOrder, useRows } from '../../hooks/useRows'
import { removeFile, uploadFile } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import type { Project } from '../../lib/types'
import { optionalUrl, validate } from '../../lib/validators'
import { Card, FileInput, PageHeader, RowActions, Toggle, toList } from '../../components/admin/parts'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog, Dialog } from '../../components/ui/Dialog'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Field } from '../../components/ui/Field'

const schema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(160),
  description: z.string().trim().max(4000, 'Keep the description under 4000 characters'),
  github_url: optionalUrl,
  live_url: optionalUrl,
  project_date: z.preprocess((v) => (v === '' ? null : v), z.string().nullable()),
})

const blank = { title: '', description: '', features: '', technologies: '', github_url: '', live_url: '', project_date: new Date().toISOString().slice(0, 10), is_featured: false, is_published: true }

export default function AdminProjects() {
  const { rows, loading, error, reload } = useRows<Project>('projects')
  const { reload: reloadSite } = usePortfolio()
  const toast = useToast()
  const [editing, setEditing] = useState<Project | 'new' | null>(null)
  const [f, setF] = useState(blank)
  const [image, setImage] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState<Project | null>(null)

  const done = async () => { await reload(); await reloadSite() }

  const open = (p: Project | 'new') => {
    setEditing(p)
    setImage(null)
    setErrors({})
    setF(p === 'new' ? blank : { title: p.title, description: p.description, features: p.features.join('\n'), technologies: p.technologies.join(', '), github_url: p.github_url ?? '', live_url: p.live_url ?? '', project_date: p.project_date ?? '', is_featured: p.is_featured, is_published: p.is_published })
  }
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(schema, f)
    if (!v.ok) return setErrors(v.errors)
    setErrors({})
    setBusy(true)
    let uploaded: string | null = null
    try {
      // Features are one per line (commas may appear inside a feature); technologies are comma separated.
      const features = Array.from(new Set(f.features.split('\n').map((x) => x.trim()).filter(Boolean)))
      const payload: Record<string, unknown> = { ...v.data, features, technologies: toList(f.technologies), is_featured: f.is_featured, is_published: f.is_published }
      const old = editing !== 'new' && editing ? editing.image_path : null
      if (image) {
        const up = await uploadFile('project-images', image)
        uploaded = up.path
        payload.image_url = up.url
        payload.image_path = up.path
      }
      const { error } = editing === 'new' ? await supabase.from('projects').insert({ ...payload, display_order: nextOrder(rows) }) : await supabase.from('projects').update(payload).eq('id', (editing as Project).id)
      if (error) throw error
      if (image) await removeFile('project-images', old)
      toast.success(editing === 'new' ? 'Project added.' : 'Project updated.')
      setEditing(null)
      await done()
    } catch (err) {
      if (uploaded) await removeFile('project-images', uploaded)
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!del) return
    setBusy(true)
    const { error } = await supabase.from('projects').delete().eq('id', del.id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    await removeFile('project-images', del.image_path)
    toast.success('Project deleted.')
    setDel(null)
    await done()
  }

  const quick = async (p: Project, patch: Partial<Project>) => {
    const { error } = await supabase.from('projects').update(patch).eq('id', p.id)
    if (error) toast.error(errMsg(error))
    else await done()
  }

  const move = async (i: number, dir: -1 | 1) => {
    try { await moveItem('projects', rows, i, dir); await done() } catch (e) { toast.error(errMsg(e)) }
  }

  return (
    <>
      <PageHeader title="Projects" description="Add, edit, reorder and publish the projects shown on your portfolio. Empty GitHub or live URLs hide the matching button." action={<Button onClick={() => open('new')} icon={<Plus className="h-4 w-4" />}>Add project</Button>} />

      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : loading ? <Skeleton className="h-48" /> : rows.length === 0 ? (
        <EmptyState title="No projects yet" hint="Add your first project to show it on the site." action={<Button onClick={() => open('new')}>Add project</Button>} />
      ) : (
        <Card className="divide-y divide-line">
          {rows.map((p, i) => (
            <div key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="h-14 w-24 shrink-0 overflow-hidden rounded-md border border-line bg-bg">
                {p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" loading="lazy" /> : <div className="grid h-full place-items-center text-xs text-muted">No image</div>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.title}</p>
                <p className="truncate text-xs text-muted">{p.technologies.join(', ') || 'No technologies'}{!p.is_published && ' · Hidden'}</p>
              </div>
              <button onClick={() => void quick(p, { is_featured: !p.is_featured })} aria-pressed={p.is_featured} aria-label={`${p.is_featured ? 'Remove featured from' : 'Mark as featured:'} ${p.title}`} className={`grid h-8 w-8 place-items-center rounded-md hover:bg-fg/10 ${p.is_featured ? 'text-cyan' : 'text-muted'}`}>
                <Star className={`h-4 w-4 ${p.is_featured ? 'fill-current' : ''}`} />
              </button>
              <RowActions label={p.title} index={i} count={rows.length} onMove={(d) => void move(i, d)} onEdit={() => open(p)} onDelete={() => setDel(p)} />
            </div>
          ))}
        </Card>
      )}

      <Dialog open={!!editing} title={editing === 'new' ? 'Add project' : 'Edit project'} onClose={() => !busy && setEditing(null)} wide>
        <form onSubmit={save} noValidate className="space-y-4">
          <FileInput bucket="project-images" label="Thumbnail" currentUrl={editing && editing !== 'new' ? editing.image_url : null} file={image} onChange={setImage} />
          <Field label="Title" required error={errors.title}><input className="field" value={f.title} onChange={set('title')} maxLength={160} /></Field>
          <Field label="Description" error={errors.description}><textarea className="field min-h-24" value={f.description} onChange={set('description')} maxLength={4000} /></Field>
          <Field label="Features" hint="One per line."><textarea className="field min-h-28" value={f.features} onChange={set('features')} /></Field>
          <Field label="Technologies" hint="Separate with commas."><input className="field" value={f.technologies} onChange={set('technologies')} placeholder="React.js, Node.js, MongoDB" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="GitHub URL" error={errors.github_url}><input className="field" value={f.github_url} onChange={set('github_url')} placeholder="https://github.com/..." /></Field>
            <Field label="Live website URL" error={errors.live_url}><input className="field" value={f.live_url} onChange={set('live_url')} placeholder="https://..." /></Field>
          </div>
          <Field label="Project date" error={errors.project_date} hint="Optional. Shown on the project card when set."><input className="field" type="date" value={f.project_date} onChange={set('project_date')} /></Field>
          <div className="divide-y divide-line rounded-lg border border-line px-4">
            <Toggle label="Featured project" checked={f.is_featured} onChange={(v) => setF((s) => ({ ...s, is_featured: v }))} />
            <Toggle label="Published" hint="Unpublished projects are hidden from visitors." checked={f.is_published} onChange={(v) => setF((s) => ({ ...s, is_published: v }))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button>
            <Button type="submit" loading={busy}>Save project</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog open={!!del} title="Delete project?" message={`"${del?.title}" and its thumbnail will be permanently removed. This cannot be undone.`} loading={busy} onConfirm={() => void remove()} onCancel={() => setDel(null)} />
    </>
  )
}
