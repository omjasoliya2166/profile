import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { isConfigured } from '../../lib/supabase'
import { loginSchema, validate } from '../../lib/validators'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { SetupNotice } from '../SetupNotice'

export default function AdminLogin() {
  const { isAdmin, loading, signIn } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [fails, setFails] = useState(0)

  if (!isConfigured) return <SetupNotice />
  if (!loading && isAdmin) return <Navigate to="/admin" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const v = validate(loginSchema, form)
    if (!v.ok) return setErrors(v.errors)
    setErrors({})
    setBusy(true)
    // Escalating delay after repeated failures slows brute force (Supabase also rate-limits server-side).
    if (fails >= 3) await new Promise((r) => setTimeout(r, Math.min(fails, 8) * 1000))
    const err = await signIn(v.data.email, v.data.password)
    setBusy(false)
    if (err) {
      setFails((n) => n + 1)
      setFormError(err)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5">
      <form onSubmit={submit} noValidate className="w-full max-w-sm rounded-2xl border border-line bg-surface p-8" aria-label="Admin sign in">
        <div className="mb-6 grid h-11 w-11 place-items-center rounded-xl bg-gradient-accent text-white"><Lock className="h-5 w-5" aria-hidden /></div>
        <h1 className="text-4xl">Admin sign in</h1>
        <p className="mt-2 text-sm text-muted">Only the portfolio owner can manage content.</p>
        <div className="mt-6 space-y-4">
          <Field label="Email" error={errors.email} required>
            <input className="field" type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Password" error={errors.password} required>
            <input className="field" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
        </div>
        {formError && <p role="alert" className="mt-4 text-sm text-danger">{formError}</p>}
        <Button type="submit" loading={busy || loading} className="mt-6 w-full">Sign in</Button>
        <a href="/" className="mt-4 block text-center text-sm text-muted hover:text-fg">Back to portfolio</a>
      </form>
    </main>
  )
}
