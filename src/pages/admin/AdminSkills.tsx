import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { z } from 'zod'
import { useToast } from '../../context/ToastContext'
import { usePortfolio } from '../../context/PortfolioContext'
import { errMsg, moveItem, nextOrder, useRows } from '../../hooks/useRows'
import { SKILL_ICONS, SkillIcon } from '../../lib/icons'
import { supabase } from '../../lib/supabase'
import type { Skill, SkillCategory } from '../../lib/types'
import { validate } from '../../lib/validators'
import { Card, PageHeader, RowActions, Toggle } from '../../components/admin/parts'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog, Dialog } from '../../components/ui/Dialog'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Field } from '../../components/ui/Field'

const skillSchema = z.object({
  name: z.string().trim().min(1, 'Enter a skill name').max(80),
  category_id: z.string().min(1, 'Choose a category'),
  icon: z.string().max(40),
})
const catSchema = z.object({ name: z.string().trim().min(1, 'Enter a category name').max(80) })

export default function AdminSkills() {
  const cats = useRows<SkillCategory>('skill_categories')
  const skills = useRows<Skill>('skills')
  const { reload: reloadSite } = usePortfolio()
  const toast = useToast()

  const [skillEdit, setSkillEdit] = useState<Skill | { category_id: string } | null>(null)
  const [sf, setSf] = useState({ name: '', category_id: '', icon: 'code', proficiency: '', showProf: false })
  const [catEdit, setCatEdit] = useState<SkillCategory | 'new' | null>(null)
  const [catName, setCatName] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [delSkill, setDelSkill] = useState<Skill | null>(null)
  const [delCat, setDelCat] = useState<SkillCategory | null>(null)

  const done = async () => { await Promise.all([cats.reload(), skills.reload()]); await reloadSite() }
  const isExisting = (s: Skill | { category_id: string } | null): s is Skill => !!s && 'id' in s

  const openSkill = (s: Skill | { category_id: string }) => {
    setSkillEdit(s); setErrors({})
    setSf(isExisting(s) ? { name: s.name, category_id: s.category_id, icon: s.icon ?? 'code', proficiency: s.proficiency?.toString() ?? '50', showProf: s.proficiency != null } : { name: '', category_id: s.category_id, icon: 'code', proficiency: '50', showProf: false })
  }

  const saveSkill = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(skillSchema, sf)
    const errs: Record<string, string> = v.ok ? {} : v.errors
    const prof = Number(sf.proficiency)
    if (sf.showProf && (!Number.isInteger(prof) || prof < 0 || prof > 100)) errs.proficiency = 'Enter a whole number from 0 to 100'
    if (!v.ok || Object.keys(errs).length) return setErrors(errs)
    setErrors({}); setBusy(true)
    const payload = { ...v.data, proficiency: sf.showProf ? prof : null }
    const inCat = skills.rows.filter((r) => r.category_id === payload.category_id)
    const { error } = isExisting(skillEdit) ? await supabase.from('skills').update(payload).eq('id', skillEdit.id) : await supabase.from('skills').insert({ ...payload, display_order: nextOrder(inCat) })
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    toast.success('Skill saved.'); setSkillEdit(null); await done()
  }

  const saveCat = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(catSchema, { name: catName })
    if (!v.ok) return setErrors(v.errors)
    setErrors({}); setBusy(true)
    const { error } = catEdit === 'new' ? await supabase.from('skill_categories').insert({ name: v.data.name, display_order: nextOrder(cats.rows) }) : await supabase.from('skill_categories').update({ name: v.data.name }).eq('id', (catEdit as SkillCategory).id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    toast.success('Category saved.'); setCatEdit(null); await done()
  }

  const removeSkill = async () => {
    if (!delSkill) return
    setBusy(true)
    const { error } = await supabase.from('skills').delete().eq('id', delSkill.id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    toast.success('Skill deleted.'); setDelSkill(null); await done()
  }
  const removeCat = async () => {
    if (!delCat) return
    setBusy(true)
    const { error } = await supabase.from('skill_categories').delete().eq('id', delCat.id)
    setBusy(false)
    if (error) return toast.error(errMsg(error))
    toast.success('Category deleted.'); setDelCat(null); await done()
  }

  const moveCat = async (i: number, d: -1 | 1) => { try { await moveItem('skill_categories', cats.rows, i, d); await done() } catch (e) { toast.error(errMsg(e)) } }
  const moveSkill = async (catId: string, i: number, d: -1 | 1) => {
    try { await moveItem('skills', skills.rows.filter((s) => s.category_id === catId), i, d); await done() } catch (e) { toast.error(errMsg(e)) }
  }

  const err = cats.error ?? skills.error
  const delCount = delCat ? skills.rows.filter((s) => s.category_id === delCat.id).length : 0

  return (
    <>
      <PageHeader title="Skills" description="Organize skills into categories. Proficiency is optional and only shown on the site when you set it." action={<Button onClick={() => { setCatEdit('new'); setCatName(''); setErrors({}) }} icon={<Plus className="h-4 w-4" />}>Add category</Button>} />

      {err ? <ErrorState message={err} onRetry={() => void done()} /> : cats.loading || skills.loading ? <Skeleton className="h-64" /> : cats.rows.length === 0 ? (
        <EmptyState title="No skill categories yet" hint="Create a category, then add skills to it." action={<Button onClick={() => { setCatEdit('new'); setCatName('') }}>Add category</Button>} />
      ) : (
        <div className="space-y-5">
          {cats.rows.map((c, ci) => {
            const items = skills.rows.filter((s) => s.category_id === c.id)
            return (
              <Card key={c.id}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
                  <h2 className="font-sans text-base font-semibold tracking-normal">{c.name}</h2>
                  <div className="flex items-center gap-2">
                    <Button small variant="ghost" onClick={() => openSkill({ category_id: c.id })} icon={<Plus className="h-3.5 w-3.5" />}>Add skill</Button>
                    <RowActions label={`${c.name} category`} index={ci} count={cats.rows.length} onMove={(d) => void moveCat(ci, d)} onEdit={() => { setCatEdit(c); setCatName(c.name); setErrors({}) }} onDelete={() => setDelCat(c)} />
                  </div>
                </div>
                {items.length === 0 ? <p className="p-4 text-sm text-muted">No skills in this category.</p> : (
                  <ul className="divide-y divide-line">
                    {items.map((s, i) => (
                      <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                        <SkillIcon name={s.icon} className="h-4 w-4 text-muted" />
                        <span className="flex-1 text-sm">{s.name}</span>
                        {s.proficiency != null && <span className="text-xs text-muted">{s.proficiency}%</span>}
                        <RowActions label={s.name} index={i} count={items.length} onMove={(d) => void moveSkill(c.id, i, d)} onEdit={() => openSkill(s)} onDelete={() => setDelSkill(s)} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={!!skillEdit} title={isExisting(skillEdit) ? 'Edit skill' : 'Add skill'} onClose={() => !busy && setSkillEdit(null)}>
        <form onSubmit={saveSkill} noValidate className="space-y-4">
          <Field label="Skill name" required error={errors.name}><input className="field" value={sf.name} onChange={(e) => setSf({ ...sf, name: e.target.value })} maxLength={80} /></Field>
          <Field label="Category" required error={errors.category_id}>
            <select className="field" value={sf.category_id} onChange={(e) => setSf({ ...sf, category_id: e.target.value })}>{cats.rows.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </Field>
          <Field label="Icon">
            <select className="field" value={sf.icon} onChange={(e) => setSf({ ...sf, icon: e.target.value })}>{Object.keys(SKILL_ICONS).map((k) => <option key={k} value={k}>{k}</option>)}</select>
          </Field>
          <div className="rounded-lg border border-line px-4">
            <Toggle label="Show proficiency bar" hint="Leave off to hide any percentage for this skill." checked={sf.showProf} onChange={(v) => setSf({ ...sf, showProf: v })} />
          </div>
          {sf.showProf && <Field label="Proficiency (0 to 100)" error={errors.proficiency}><input className="field" type="number" min={0} max={100} step={1} value={sf.proficiency} onChange={(e) => setSf({ ...sf, proficiency: e.target.value })} /></Field>}
          <div className="flex justify-end gap-2 pt-2"><Button variant="ghost" onClick={() => setSkillEdit(null)} disabled={busy}>Cancel</Button><Button type="submit" loading={busy}>Save skill</Button></div>
        </form>
      </Dialog>

      <Dialog open={!!catEdit} title={catEdit === 'new' ? 'Add category' : 'Rename category'} onClose={() => !busy && setCatEdit(null)}>
        <form onSubmit={saveCat} noValidate className="space-y-4">
          <Field label="Category name" required error={errors.name}><input className="field" value={catName} onChange={(e) => setCatName(e.target.value)} maxLength={80} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setCatEdit(null)} disabled={busy}>Cancel</Button><Button type="submit" loading={busy}>Save category</Button></div>
        </form>
      </Dialog>

      <ConfirmDialog open={!!delSkill} title="Delete skill?" message={`"${delSkill?.name}" will be removed from your portfolio.`} loading={busy} onConfirm={() => void removeSkill()} onCancel={() => setDelSkill(null)} />
      <ConfirmDialog open={!!delCat} title="Delete category?" message={`"${delCat?.name}"${delCount ? ` and its ${delCount} skill${delCount === 1 ? '' : 's'}` : ''} will be permanently deleted.`} loading={busy} onConfirm={() => void removeCat()} onCancel={() => setDelCat(null)} />
    </>
  )
}
