import { useEffect, useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/ToastContext'
import { errMsg } from '../../hooks/useRows'
import { removeFile, uploadFile } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { optionalUrl, validate } from '../../lib/validators'
import { z } from 'zod'
import { Card, FileInput, PageHeader } from '../../components/admin/parts'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'

const schema = z.object({
  full_name: z.string().trim().min(1, 'Enter your name').max(120),
  title: z.string().trim().min(1, 'Enter a title').max(240),
  hero_intro: z.string().trim().max(1200, 'Keep the introduction under 1200 characters'),
  about: z.string().trim().max(6000, 'Keep the about text under 6000 characters'),
  email: z.preprocess((v) => (typeof v === 'string' && !v.trim() ? null : v), z.string().trim().email('Enter a valid email').max(254).nullable()),
  linkedin_url: optionalUrl,
  github_url: optionalUrl,
})

export default function AdminProfile() {
  const { profile, reload } = usePortfolio()
  const toast = useToast()
  const [f, setF] = useState({ full_name: '', title: '', hero_intro: '', about: '', email: '', linkedin_url: '', github_url: '' })
  const [image, setImage] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (profile) setF({ full_name: profile.full_name, title: profile.title, hero_intro: profile.hero_intro, about: profile.about, email: profile.email ?? '', linkedin_url: profile.linkedin_url ?? '', github_url: profile.github_url ?? '' })
  }, [profile])

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(schema, f)
    if (!v.ok) return setErrors(v.errors)
    setErrors({})
    setBusy(true)
    try {
      const patch: Record<string, unknown> = { ...v.data }
      let oldPath: string | null = null
      if (image) {
        const up = await uploadFile('profile-images', image)
        oldPath = profile?.profile_image_path ?? null
        patch.profile_image_url = up.url
        patch.profile_image_path = up.path
      }
      const { error } = profile?.id ? await supabase.from('profiles').update(patch).eq('id', profile.id) : await supabase.from('profiles').insert(patch)
      if (error) throw error
      await removeFile('profile-images', oldPath)
      setImage(null)
      await reload()
      toast.success('Profile saved.')
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Profile" description="Your name, introduction and links shown across the site. The LeetCode username and resume have their own pages." />
      <form onSubmit={submit} noValidate>
        <Card className="space-y-5 p-6">
          <FileInput bucket="profile-images" label="Profile image" currentUrl={profile?.profile_image_url} file={image} onChange={setImage} />
          <Field label="Full name" required error={errors.full_name}><input className="field" value={f.full_name} onChange={set('full_name')} maxLength={120} /></Field>
          <Field label="Professional title" required error={errors.title}><input className="field" value={f.title} onChange={set('title')} maxLength={240} /></Field>
          <Field label="Hero introduction" error={errors.hero_intro} hint="Shown under your name on the home page."><textarea className="field min-h-28" value={f.hero_intro} onChange={set('hero_intro')} maxLength={1200} /></Field>
          <Field label="About me" error={errors.about} hint="Separate paragraphs with a blank line."><textarea className="field min-h-44" value={f.about} onChange={set('about')} maxLength={6000} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email" error={errors.email}><input className="field" type="email" value={f.email} onChange={set('email')} /></Field>
            <span />
            <Field label="LinkedIn URL" error={errors.linkedin_url}><input className="field" value={f.linkedin_url} onChange={set('linkedin_url')} placeholder="https://linkedin.com/in/..." /></Field>
            <Field label="GitHub URL" error={errors.github_url}><input className="field" value={f.github_url} onChange={set('github_url')} placeholder="https://github.com/..." /></Field>
          </div>
        </Card>
        <div className="mt-6 flex justify-end"><Button type="submit" loading={busy} icon={<Save className="h-4 w-4" />}>Save profile</Button></div>
      </form>
    </>
  )
}
