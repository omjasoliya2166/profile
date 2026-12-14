import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { z } from 'zod'
import { useToast } from '../../context/ToastContext'
import { usePortfolio } from '../../context/PortfolioContext'
import { errMsg, moveItem, nextOrder, useRows } from '../../hooks/useRows'
import { removeFile, uploadFile } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import type { Achievement } from '../../lib/types'
import { validate } from '../../lib/validators'
import { Card, FileInput, PageHeader, RowActions } from '../../components/admin/parts'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog, Dialog } from '../../components/ui/Dialog'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Field } from '../../components/ui/Field'

const schema = z.object({ title: z.string().trim().min(1, 'Enter the achievement').max(300), description: z.string().trim().max(2000) })

export default function AdminAchievements() {
  const { rows, loading, error, reload } = useRows<Achievement>('achievements')
  const { reload: reloadSite } = usePortfolio()
  const toast = useToast()
  const [editing, setEditing] = useState<Achievement | 'new' | null>(null)
  const [f, setF] = useState({ title: '', description: '' })
  const [image, setImage] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState<Achievement | null>(null)
  const done = async () => { await reload(); await reloadSite() }

  const open = (a: Achievement | 'new') => { setEditing(a); setImage(null); setErrors({}); setF(a === 'new' ? { title: '', description: '' } : { title: a.title, description: a.description }) }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(schema, f)
    if (!v.ok) return setErrors(v.errors)
    setErrors({}); setBusy(true)
    let uploaded: string | null = null
    try {
      const payload: Record<string, unknown> = { ...v.data }
      const old = editing !== 'new' && editing ? editing.image_path : null
      if (image) { const up = await uploadFile('project-images', image, 'achievements'); uploaded = up.path; payload.image_url = up.url; payload.image_path = up.path }
      const { error } = editing === 'new' ? await supabase.from('achievements').insert({ ...payload, display_order: nextOrder(rows) }) : await supabase.from('achievements').update(payload).eq('id', (editing as Achievement).id)
      if (error) throw error
      if (image) await removeFile('project-images', old)
      toast.success('Achievement saved.'); setEditing(null); await done()
    } catch (err) {
      if (uploaded) await removeFile('project-images', uploaded)
      toast.error(errMsg(err))
    } finally { setBusy(false) }
  }

  const remove = async () => {
    if (!del) return
    setBusy(true)
    const { error } = await supabase.from('achievements').delete().eq('id', del.id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    await removeFile('project-images', del.image_path)
    toast.success('Achievement deleted.'); setDel(null); await done()
  }
  const move = async (i: number, d: -1 | 1) => { try { await moveItem('achievements', rows, i, d); await done() } catch (e) { toast.error(errMsg(e)) } }

  return (
    <>
      <PageHeader title="Achievements" action={<Button onClick={() => open('new')} icon={<Plus className="h-4 w-4" />}>Add achievement</Button>} />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : loading ? <Skeleton className="h-40" /> : rows.length === 0 ? (
        <EmptyState title="No achievements yet" action={<Button onClick={() => open('new')}>Add achievement</Button>} />
      ) : (
        <Card className="divide-y divide-line">
          {rows.map((a, i) => (
            <div key={a.id} className="flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1"><p className="font-medium">{a.title}</p>{a.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted">{a.description}</p>}</div>
              <RowActions label={a.title} index={i} count={rows.length} onMove={(d) => void move(i, d)} onEdit={() => open(a)} onDelete={() => setDel(a)} />
            </div>
          ))}
        </Card>
      )}
      <Dialog open={!!editing} title={editing === 'new' ? 'Add achievement' : 'Edit achievement'} onClose={() => !busy && setEditing(null)}>
        <form onSubmit={save} noValidate className="space-y-4">
          <Field label="Achievement" required error={errors.title}><textarea className="field min-h-20" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={300} /></Field>
          <Field label="Details (optional)" error={errors.description}><textarea className="field min-h-20" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={2000} /></Field>
          <FileInput bucket="project-images" label="Supporting image (optional)" currentUrl={editing && editing !== 'new' ? editing.image_url : null} file={image} onChange={setImage} />
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button type="submit" loading={busy}>Save achievement</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={!!del} title="Delete achievement?" message="This achievement will be permanently removed." loading={busy} onConfirm={() => void remove()} onCancel={() => setDel(null)} />
    </>
  )
}
