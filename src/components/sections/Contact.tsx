import { useState, type FormEvent } from 'react'
import { Mail, Send } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabase'
import { contactSchema, validate } from '../../lib/validators'
import { GithubIcon, LinkedinIcon } from '../ui/Brand'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Reveal } from '../ui/Reveal'
import { SectionShell } from './SectionShell'

const EMPTY = { name: '', email: '', subject: '', message: '' }
const COOLDOWN_MS = 30_000

export function Contact() {
  const { profile } = usePortfolio()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [trap, setTrap] = useState('') // honeypot: real users never see or fill this

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus(null)
    if (trap) return // silently drop bots
    const v = validate(contactSchema, form)
    if (!v.ok) {
      setErrors(v.errors)
      return
    }
    setErrors({})
    let last = 0
    try { last = Number(localStorage.getItem('contact:last') ?? 0) } catch { /* ignore */ }
    if (Date.now() - last < COOLDOWN_MS) {
      setStatus({ ok: false, text: 'Please wait a few seconds before sending another message.' })
      return
    }
    setSending(true)
    const { error } = await supabase.from('contact_messages').insert(v.data)
    setSending(false)
    if (error) {
      setStatus({ ok: false, text: 'Your message could not be sent. Please try again, or email me directly.' })
      toast.error('Message not sent.')
      return
    }
    try { localStorage.setItem('contact:last', String(Date.now())) } catch { /* ignore */ }
    setForm(EMPTY)
    setStatus({ ok: true, text: 'Message sent. Thank you, I will reply by email.' })
    toast.success('Message sent.')
  }

  const email = profile?.email

  return (
    <SectionShell id="contact" title="Contact" intro="Open to internships, placements and conversations about software.">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <ul className="space-y-3">
            {email && (
              <li>
                <a href={`mailto:${email}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-fg/30">
                  <Mail className="h-5 w-5 text-cyan" aria-hidden />
                  <span><span className="block text-xs text-muted">Email</span>{email}</span>
                </a>
              </li>
            )}
            {profile?.linkedin_url && (
              <li>
                <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-fg/30">
                  <LinkedinIcon className="h-5 w-5 text-cyan" />
                  <span className="min-w-0"><span className="block text-xs text-muted">LinkedIn</span><span className="block truncate">{profile.linkedin_url.replace(/^https?:\/\/(www\.)?/, '')}</span></span>
                </a>
              </li>
            )}
            {profile?.github_url && (
              <li>
                <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-fg/30">
                  <GithubIcon className="h-5 w-5 text-cyan" />
                  <span className="min-w-0"><span className="block text-xs text-muted">GitHub</span><span className="block truncate">{profile.github_url.replace(/^https?:\/\/(www\.)?/, '')}</span></span>
                </a>
              </li>
            )}
          </ul>
        </Reveal>

        <Reveal delay={0.08}>
          <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-line bg-surface p-6 sm:p-8" aria-label="Contact form">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" required error={errors.name}>
                <input className="field" value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} />
              </Field>
              <Field label="Email" required error={errors.email}>
                <input className="field" type="email" value={form.email} onChange={set('email')} autoComplete="email" maxLength={254} />
              </Field>
            </div>
            <Field label="Subject" required error={errors.subject}>
              <input className="field" value={form.subject} onChange={set('subject')} maxLength={200} />
            </Field>
            <Field label="Message" required error={errors.message} hint={`${form.message.length}/5000`}>
              <textarea className="field min-h-36 resize-y" value={form.message} onChange={set('message')} maxLength={5000} />
            </Field>
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
              <label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button type="submit" loading={sending} icon={<Send className="h-4 w-4" />}>
                Send message
              </Button>
              {status && (
                <p role={status.ok ? 'status' : 'alert'} className={`text-sm ${status.ok ? 'text-ok' : 'text-danger'}`}>
                  {status.text}
                </p>
              )}
            </div>
          </form>
        </Reveal>
      </div>
    </SectionShell>
  )
}
