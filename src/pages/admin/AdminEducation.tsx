import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { z } from 'zod'
import { useToast } from '../../context/ToastContext'
import { usePortfolio } from '../../context/PortfolioContext'
import { errMsg, moveItem, nextOrder, useRows } from '../../hooks/useRows'
import { supabase } from '../../lib/supabase'
import type { Education } from '../../lib/types'
import { formatDate, validate } from '../../lib/validators'
import { Card, PageHeader, RowActions } from '../../components/admin/parts'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog, Dialog } from '../../components/ui/Dialog'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Field } from '../../components/ui/Field'

const n = (v: unknown) => (typeof v === 'string' && !v.trim() ? null : v)
const schema = z.object({
  institution: z.string().trim().min(1, 'Enter the institution').max(200),
  qualification: z.preprocess(n, z.string().trim().max(200).nullable()),
  score_label: z.preprocess(n, z.string().trim().max(30).nullable()),
  score_value: z.preprocess(n, z.string().trim().max(30).nullable()),
  location: z.preprocess(n, z.string().trim().max(120).nullable()),
  start_date: z.preprocess(n, z.string().nullable()),
  end_date: z.preprocess(n, z.string().nullable()),
}).refine((d) => !d.start_date || !d.end_date || d.end_date >= d.start_date, { path: ['end_date'], message: 'End date must be after the start date' })

const blank = { institution: '', qualification: '', score_label: '', score_value: '', location: '', start_date: '', end_date: '' }

export default function AdminEducation() {
  const { rows, loading, error, reload } = useRows<Education>('education')
  const { reload: reloadSite } = usePortfolio()
  const toast = useToast()
  const [editing, setEditing] = useState<Education | 'new' | null>(null)
  const [f, setF] = useState(blank)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState<Education | null>(null)
  const done = async () => { await reload(); await reloadSite() }
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))

  const open = (e: Education | 'new') => {
    setEditing(e); setErrors({})
    setF(e === 'new' ? blank : { institution: e.institution, qualification: e.qualification ?? '', score_label: e.score_label ?? '', score_value: e.score_value ?? '', location: e.location ?? '', start_date: e.start_date ?? '', end_date: e.end_date ?? '' })
  }

  const save = async (ev: FormEvent) => {
    ev.preventDefault()
    const v = validate(schema, f)
    if (!v.ok) return setErrors(v.errors)
    setErrors({}); setBusy(true)
    const { error } = editing === 'new' ? await supabase.from('education').insert({ ...v.data, display_order: nextOrder(rows) }) : await supabase.from('education').update(v.data).eq('id', (editing as Education).id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    toast.success('Education saved.'); setEditing(null); await done()
  }

  const remove = async () => {
    if (!del) return
    setBusy(true)
    const { error } = await supabase.from('education').delete().eq('id', del.id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    toast.success('Education deleted.'); setDel(null); await done()
  }
  const move = async (i: number, d: -1 | 1) => { try { await moveItem('education', rows, i, d); await done() } catch (e) { toast.error(errMsg(e)) } }

  return (
    <>
      <PageHeader title="Education" description="Dates are optional. Leave them empty if you do not want to show them." action={<Button onClick={() => open('new')} icon={<Plus className="h-4 w-4" />}>Add education</Button>} />
      {error ? <ErrorState message={error} onRetry={() => void reload()} /> : loading ? <Skeleton className="h-40" /> : rows.length === 0 ? (
        <EmptyState title="No education added" action={<Button onClick={() => open('new')}>Add education</Button>} />
      ) : (
        <Card className="divide-y divide-line">
          {rows.map((e, i) => (
            <div key={e.id} className="flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{e.institution}</p>
                <p className="text-xs text-muted">{[e.qualification, e.score_value && `${e.score_label ?? 'Score'}: ${e.score_value}`, e.location, e.start_date && `${formatDate(e.start_date)} to ${e.end_date ? formatDate(e.end_date) : 'Present'}`].filter(Boolean).join(' · ')}</p>
              </div>
              <RowActions label={e.institution} index={i} count={rows.length} onMove={(d) => void move(i, d)} onEdit={() => open(e)} onDelete={() => setDel(e)} />
            </div>
          ))}
        </Card>
      )}
      <Dialog open={!!editing} title={editing === 'new' ? 'Add education' : 'Edit education'} onClose={() => !busy && setEditing(null)} wide>
        <form onSubmit={save} noValidate className="space-y-4">
          <Field label="Institution" required error={errors.institution}><input className="field" value={f.institution} onChange={set('institution')} maxLength={200} /></Field>
          <Field label="Qualification" error={errors.qualification}><input className="field" value={f.qualification} onChange={set('qualification')} maxLength={200} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Score label" hint="For example CPI or Percentage" error={errors.score_label}><input className="field" value={f.score_label} onChange={set('score_label')} maxLength={30} /></Field>
            <Field label="Marks" hint="For example 7.45 or 94.14%" error={errors.score_value}><input className="field" value={f.score_value} onChange={set('score_value')} maxLength={30} /></Field>
          </div>
          <Field label="Location" error={errors.location}><input className="field" value={f.location} onChange={set('location')} maxLength={120} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" error={errors.start_date}><input className="field" type="date" value={f.start_date} onChange={set('start_date')} /></Field>
            <Field label="End date" error={errors.end_date}><input className="field" type="date" value={f.end_date} onChange={set('end_date')} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button type="submit" loading={busy}>Save education</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={!!del} title="Delete education?" message={`"${del?.institution}" will be permanently removed.`} loading={busy} onConfirm={() => void remove()} onCancel={() => setDel(null)} />
    </>
  )
}
