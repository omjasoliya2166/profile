import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, Save } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/ToastContext'
import { errMsg } from '../../hooks/useRows'
import { isLeetCodeData, readCachedStats, syncStats } from '../../lib/leetcode'
import { supabase } from '../../lib/supabase'
import type { LeetCodeRow } from '../../lib/types'
import { Card, PageHeader } from '../../components/admin/parts'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'

const USERNAME = /^[A-Za-z0-9_.-]{1,40}$/
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never')

export default function AdminLeetCode() {
  const { profile, reload } = usePortfolio()
  const toast = useToast()
  const [username, setUsername] = useState('')
  const [error, setError] = useState<string>()
  const [row, setRow] = useState<LeetCodeRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    setUsername(profile?.leetcode_username ?? '')
    if (profile?.leetcode_username) void readCachedStats(profile.leetcode_username).then(setRow)
  }, [profile?.leetcode_username])

  const refresh = async () => {
    setRefreshing(true)
    const res = await syncStats(true)
    setRefreshing(false)
    if (res.stats) setRow(res.stats)
    if (res.status === 'refreshed') toast.success('Statistics refreshed from LeetCode.')
    else if (res.status === 'throttled') toast.info('Refreshed a moment ago. Wait 15 seconds and try again.')
    else if (res.status === 'not_configured') toast.error('Save a LeetCode username first.')
    else toast.error(res.error ?? 'Refresh failed.')
  }

  const save = async () => {
    const u = username.trim()
    if (!USERNAME.test(u)) return setError('Use 1 to 40 letters, numbers, dots, dashes or underscores.')
    setError(undefined)
    if (!profile?.id) return toast.error('Save your profile first.')
    setSaving(true)
    const { error: e } = await supabase.from('profiles').update({ leetcode_username: u }).eq('id', profile.id)
    if (e) {
      setSaving(false)
      return toast.error(errMsg(e))
    }
    await reload()
    toast.success('Username saved. Fetching statistics...')
    await refresh()
    setSaving(false)
  }

  const d = isLeetCodeData(row?.data) ? row.data : null

  return (
    <>
      <PageHeader title="LeetCode" description="Statistics are fetched on the server from your public LeetCode profile and cached. They refresh automatically every 6 hours." />
      <div className="space-y-6">
        <Card className="space-y-4 p-6">
          <Field label="LeetCode username" error={error} hint="The username from leetcode.com/u/<username>">
            <input className="field" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={40} />
          </Field>
          <Button onClick={save} loading={saving} icon={<Save className="h-4 w-4" />}>Save username</Button>
        </Card>

        <Card className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-semibold tracking-normal">Last fetched statistics</h2>
            <Button small variant="ghost" onClick={refresh} loading={refreshing} disabled={!profile?.leetcode_username} icon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh now</Button>
          </div>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div><dt className="text-muted">Last successful fetch</dt><dd className="font-medium">{when(row?.fetched_at ?? null)}</dd></div>
            <div><dt className="text-muted">Last attempt</dt><dd className="font-medium">{when(row?.last_attempt_at ?? null)}</dd></div>
            <div><dt className="text-muted">Status</dt><dd className="flex items-center gap-1.5 font-medium">{row?.last_error ? <><AlertTriangle className="h-4 w-4 text-danger" /> Error</> : d ? <><CheckCircle2 className="h-4 w-4 text-ok" /> Healthy</> : 'No data yet'}</dd></div>
          </dl>
          {row?.last_error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm">{row.last_error}</p>}
          {d ? (
            <dl className="grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm sm:grid-cols-4">
              <div><dt className="text-muted">Solved</dt><dd className="font-display text-3xl">{d.solved.all}</dd></div>
              <div><dt className="text-muted">Easy</dt><dd className="font-display text-3xl">{d.solved.easy}</dd></div>
              <div><dt className="text-muted">Medium</dt><dd className="font-display text-3xl">{d.solved.medium}</dd></div>
              <div><dt className="text-muted">Hard</dt><dd className="font-display text-3xl">{d.solved.hard}</dd></div>
            </dl>
          ) : (
            <p className="text-sm text-muted">Nothing has been fetched yet. If a refresh fails, check that the <code>leetcode-sync</code> Edge Function is deployed (see README).</p>
          )}
        </Card>
      </div>
    </>
  )
}
