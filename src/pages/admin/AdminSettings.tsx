import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { z } from 'zod'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/ToastContext'
import { errMsg } from '../../hooks/useRows'
import { supabase } from '../../lib/supabase'
import type { SectionKey } from '../../lib/types'
import { optionalUrl, validate } from '../../lib/validators'
import { Card, PageHeader, Toggle } from '../../components/admin/parts'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'about', label: 'About' },
  { key: 'education', label: 'Education' },
  { key: 'skills', label: 'Skills' },
  { key: 'projects', label: 'Projects' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'achievements', label: 'Achievements' },
  { key: 'leetcode', label: 'LeetCode' },
  { key: 'contact', label: 'Contact' },
]

const schema = z.object({
  seo_title: z.string().trim().min(1, 'Enter a title').max(120, 'Keep the title under 120 characters'),
  seo_description: z.string().trim().max(320, 'Keep the description under 320 characters'),
  hero_primary_cta: z.string().trim().min(1, 'Enter button text').max(40),
  linkedin_url: optionalUrl,
  github_url: optionalUrl,
})

export default function AdminSettings() {
  const { settings, profile, reload } = usePortfolio()
  const toast = useToast()
  const [f, setF] = useState({ seo_title: '', seo_description: '', hero_primary_cta: 'View my projects', linkedin_url: '', github_url: '' })
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [sections, setSections] = useState<Record<SectionKey, boolean>>(() => Object.fromEntries(SECTIONS.map((s) => [s.key, true])) as Record<SectionKey, boolean>)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setF({
      seo_title: settings?.seo_title ?? '',
      seo_description: settings?.seo_description ?? '',
      hero_primary_cta: settings?.hero_primary_cta ?? 'View my projects',
      linkedin_url: profile?.linkedin_url ?? '',
      github_url: profile?.github_url ?? '',
    })
    if (settings) {
      setTheme(settings.default_theme)
      setSections((s) => ({ ...s, ...settings.sections }))
    }
  }, [settings, profile])

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))

  const save = async () => {
    const v = validate(schema, f)
    if (!v.ok) return setErrors(v.errors)
    setErrors({})
    setBusy(true)
    try {
      const { linkedin_url, github_url, ...site } = v.data
      const payload = { ...site, default_theme: theme, sections }
      const a = settings?.id ? await supabase.from('site_settings').update(payload).eq('id', settings.id) : await supabase.from('site_settings').insert(payload)
      if (a.error) throw a.error
      if (profile?.id) {
        const b = await supabase.from('profiles').update({ linkedin_url, github_url }).eq('id', profile.id)
        if (b.error) throw b.error
      }
      await reload()
      toast.success('Website settings saved.')
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Website settings" description="Control sections, theme, hero button, social links and search engine details." />
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="mb-2 font-sans text-base font-semibold tracking-normal">Sections</h2>
          <p className="mb-3 text-sm text-muted">Turn off a section to hide it and its navigation link. Content is kept.</p>
          <div className="divide-y divide-line">
            {SECTIONS.map((s) => <Toggle key={s.key} label={s.label} checked={sections[s.key] !== false} onChange={(v) => setSections((p) => ({ ...p, [s.key]: v }))} />)}
          </div>
        </Card>

        <Card className="space-y-5 p-6">
          <h2 className="font-sans text-base font-semibold tracking-normal">Appearance and hero</h2>
          <Field label="Default theme" hint="Visitors can still switch themes; their choice is remembered.">
            <select className="field" value={theme} onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </Field>
          <Field label="Hero primary button text" required error={errors.hero_primary_cta}><input className="field" value={f.hero_primary_cta} onChange={set('hero_primary_cta')} maxLength={40} /></Field>
          <p className="text-xs text-muted">Hero name, title and introduction are edited on the Profile page.</p>
        </Card>

        <Card className="space-y-5 p-6">
          <h2 className="font-sans text-base font-semibold tracking-normal">Social links</h2>
          <Field label="LinkedIn URL" error={errors.linkedin_url}><input className="field" value={f.linkedin_url} onChange={set('linkedin_url')} /></Field>
          <Field label="GitHub URL" error={errors.github_url}><input className="field" value={f.github_url} onChange={set('github_url')} /></Field>
        </Card>

        <Card className="space-y-5 p-6">
          <h2 className="font-sans text-base font-semibold tracking-normal">SEO</h2>
          <Field label="Page title" required error={errors.seo_title}><input className="field" value={f.seo_title} onChange={set('seo_title')} maxLength={120} /></Field>
          <Field label="Meta description" error={errors.seo_description} hint={`${f.seo_description.length}/320`}><textarea className="field min-h-24" value={f.seo_description} onChange={set('seo_description')} maxLength={320} /></Field>
        </Card>

        <div className="flex justify-end"><Button onClick={save} loading={busy} icon={<Save className="h-4 w-4" />}>Save settings</Button></div>
      </div>
    </>
  )
}
