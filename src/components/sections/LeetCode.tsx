import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { isLeetCodeData, readCachedStats, syncStats } from '../../lib/leetcode'
import type { LeetCodeRow } from '../../lib/types'
import { LeetcodeIcon } from '../ui/Brand'
import { Button, LinkButton } from '../ui/Button'
import { Skeleton } from '../ui/Feedback'
import { Reveal } from '../ui/Reveal'
import { Heatmap } from '../Heatmap'
import { SectionShell } from './SectionShell'

const nf = (n: number | null | undefined) => (n == null ? 'Not available' : n.toLocaleString('en-IN'))

function ago(iso: string | null) {
  if (!iso) return 'never'
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} hr ago`
  return `${Math.round(h / 24)} days ago`
}

function Ring({ value, total, label, color }: { value: number; total: number | null; label: string; color: string }) {
  const pct = total ? Math.min(1, value / total) : 0
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" role="img" aria-label={`${value} ${label} problems solved${total ? ` of ${total}` : ''}`}>
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgb(var(--fg) / 0.08)" strokeWidth="7" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div>
        <p className="font-display text-4xl leading-none">{value}</p>
        <p className="mt-1 text-sm text-muted">
          {label}
          {total ? ` of ${total}` : ''}
        </p>
      </div>
    </div>
  )
}

export function LeetCode() {
  const { profile } = usePortfolio()
  const { isAdmin } = useAuth()
  const toast = useToast()
  const username = profile?.leetcode_username ?? null
  const [row, setRow] = useState<LeetCodeRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [serviceError, setServiceError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!username) {
      setLoading(false)
      return
    }
    const cached = await readCachedStats(username)
    setRow(cached)
    setLoading(false)
    // Triggers a server-side refresh only when the cache is older than 6 hours.
    const res = await syncStats(false)
    if (res.stats) setRow(res.stats)
    setServiceError(res.status === 'error' && !res.stats ? (res.error ?? null) : null)
  }, [username])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  const refresh = async () => {
    setRefreshing(true)
    const res = await syncStats(true)
    setRefreshing(false)
    if (res.stats) setRow(res.stats)
    if (res.status === 'refreshed') toast.success('LeetCode statistics updated.')
    else if (res.status === 'error') toast.error(res.error ?? 'Could not refresh statistics.')
    else toast.info(isAdmin ? 'Refreshed recently. Try again in a few seconds.' : 'Statistics refresh automatically every 6 hours.')
  }

  if (!username) return null
  const d = isLeetCodeData(row?.data) ? row.data : null
  const profileUrl = `https://leetcode.com/u/${encodeURIComponent(username)}/`

  return (
    <SectionShell id="leetcode" title="LeetCode" intro="Live problem-solving statistics pulled from my public LeetCode profile.">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {row?.fetched_at ? <>Last updated {ago(row.fetched_at)}</> : 'No statistics fetched yet'}
        </p>
        <div className="flex gap-2">
          <Button small variant="ghost" onClick={refresh} loading={refreshing} icon={<RefreshCw className="h-3.5 w-3.5" />}>
            Refresh statistics
          </Button>
          <LinkButton small href={profileUrl} external icon={<LeetcodeIcon className="h-4 w-4" />}>
            View LeetCode profile <ExternalLink className="h-3 w-3" />
          </LinkButton>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : !d ? (
        <div role="status" className="rounded-2xl border border-dashed border-line p-8 text-center">
          <AlertTriangle className="mx-auto mb-3 h-6 w-6 text-muted" aria-hidden />
          <p className="font-medium">Statistics are not available right now</p>
          <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
            {row?.last_error ?? serviceError ?? 'The statistics have not been fetched yet. They load automatically from LeetCode and appear here once the first fetch succeeds.'}{' '}
            No numbers are shown until real data is received. You can still open the live profile on LeetCode.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {row?.last_error && (
            <p role="status" className="flex items-start gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-violet" aria-hidden />
              The latest refresh failed ({row.last_error}) so the last successful data from {ago(row.fetched_at)} is shown.
            </p>
          )}

          <Reveal>
            <div className="grid gap-4 lg:grid-cols-[1.1fr_1.6fr]">
              <div className="rounded-2xl border border-line bg-surface p-6">
                <p className="text-sm text-muted">Problems solved</p>
                <p className="mt-1 font-display text-8xl leading-none text-gradient">{d.solved.all}</p>
                <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-5 text-sm">
                  <div><dt className="text-muted">Total submissions</dt><dd className="font-medium">{nf(d.submissions.total)}</dd></div>
                  <div><dt className="text-muted">Acceptance rate</dt><dd className="font-medium">{d.acceptance_rate != null ? `${d.acceptance_rate}%` : 'Not available'}</dd></div>
                  <div><dt className="text-muted">Global ranking</dt><dd className="font-medium">{nf(d.ranking)}</dd></div>
                  <div><dt className="text-muted">Active days (year)</dt><dd className="font-medium">{nf(d.total_active_days)}</dd></div>
                </dl>
              </div>

              <div className="grid gap-6 rounded-2xl border border-line bg-surface p-6 sm:grid-cols-2">
                <Ring value={d.solved.easy} total={d.totals.easy} label="Easy" color="rgb(var(--cyan))" />
                <Ring value={d.solved.medium} total={d.totals.medium} label="Medium" color="rgb(var(--violet))" />
                <Ring value={d.solved.hard} total={d.totals.hard} label="Hard" color="rgb(var(--fg) / 0.75)" />
                <div className="rounded-xl border border-line p-4">
                  <p className="text-sm text-muted">Contest rating</p>
                  {d.contest ? (
                    <>
                      <p className="font-display text-4xl">{nf(d.contest.rating)}</p>
                      <p className="mt-1 text-xs text-muted">
                        {d.contest.attended} contest{d.contest.attended === 1 ? '' : 's'}
                        {d.contest.global_ranking != null && <> · rank {nf(d.contest.global_ranking)}</>}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-muted">No contests attended yet.</p>
                  )}
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal>
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="mb-5 font-sans text-base font-semibold tracking-normal">Submission activity</h3>
              <Heatmap calendar={d.calendar} />
            </div>
          </Reveal>

          <Reveal>
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="mb-2 font-sans text-base font-semibold tracking-normal">Recently solved</h3>
              {d.recent.length === 0 ? (
                <p className="text-sm text-muted">No recent accepted submissions were returned by LeetCode.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {d.recent.slice(0, 8).map((r, i) => (
                    <li key={`${r.slug}-${i}`} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <a href={`https://leetcode.com/problems/${encodeURIComponent(r.slug)}/`} target="_blank" rel="noopener noreferrer" className="hover:text-cyan">
                        {r.title}
                      </a>
                      <time className="shrink-0 text-xs text-muted" dateTime={new Date(r.timestamp * 1000).toISOString()}>
                        {new Date(r.timestamp * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        </div>
      )}
    </SectionShell>
  )
}
