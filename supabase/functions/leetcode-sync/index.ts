// Supabase Edge Function: leetcode-sync
// Fetches PUBLIC LeetCode statistics for the username saved in `profiles`, stores them in
// `leetcode_stats`, and returns the cached row. Runs server-side, so the browser never talks
// to LeetCode and the service-role key never leaves Supabase.
//
// Who can trigger what:
//  - Anyone: returns cached data; triggers a refresh only if the cache is older than STALE_MS
//    (this is the automatic periodic refresh) and not attempted within MIN_RETRY_MS.
//  - Authenticated admin with { force: true }: refreshes immediately (manual button).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const STALE_MS = 6 * 60 * 60 * 1000 // refresh public data every 6 hours
const MIN_RETRY_MS = 5 * 60 * 1000 // after a failure, wait 5 min before trying again
const ADMIN_MIN_GAP_MS = 15 * 1000 // protects LeetCode from button spamming

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const QUERY = `
query userStats($username: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $username) {
    username
    profile { ranking }
    submitStats {
      acSubmissionNum { difficulty count submissions }
      totalSubmissionNum { difficulty count submissions }
    }
    userCalendar { streak totalActiveDays submissionCalendar }
  }
  userContestRanking(username: $username) {
    attendedContestsCount rating globalRanking totalParticipants topPercentage
  }
  recentAcSubmissionList(username: $username, limit: 15) { title titleSlug timestamp }
}`

type Row = { difficulty: string; count: number; submissions?: number }
const pick = (rows: Row[] | undefined, d: string) => rows?.find((r) => r.difficulty === d)

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

class FetchError extends Error {}

async function fetchLeetCode(username: string) {
  let res: Response
  try {
    res = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: `https://leetcode.com/u/${username}/`,
        Origin: 'https://leetcode.com',
        'User-Agent': 'Mozilla/5.0 (compatible; PortfolioStatsBot/1.0)',
      },
      body: JSON.stringify({ query: QUERY, variables: { username } }),
      signal: AbortSignal.timeout(15000),
    })
  } catch (e) {
    throw new FetchError(`Could not reach LeetCode (${e instanceof Error ? e.message : 'network error'}).`)
  }
  if (res.status === 429) throw new FetchError('LeetCode rate limit reached. Statistics will refresh automatically later.')
  if (!res.ok) throw new FetchError(`LeetCode responded with HTTP ${res.status}.`)

  const payload = await res.json().catch(() => null)
  const d = payload?.data
  if (!d?.matchedUser) {
    throw new FetchError(`LeetCode user "${username}" was not found or the profile is private.`)
  }

  const m = d.matchedUser
  const ac: Row[] = m.submitStats?.acSubmissionNum ?? []
  const total: Row[] = m.submitStats?.totalSubmissionNum ?? []
  const q: Row[] = d.allQuestionsCount ?? []
  const acAll = pick(ac, 'All')
  const totalAll = pick(total, 'All')

  let calendar: Record<string, number> = {}
  try {
    calendar = JSON.parse(m.userCalendar?.submissionCalendar ?? '{}')
  } catch {
    calendar = {}
  }

  const acceptance =
    acAll?.submissions != null && totalAll?.submissions
      ? Math.round((acAll.submissions / totalAll.submissions) * 1000) / 10
      : null

  const c = d.userContestRanking
  return {
    username: m.username,
    ranking: m.profile?.ranking ?? null,
    solved: {
      all: acAll?.count ?? 0,
      easy: pick(ac, 'Easy')?.count ?? 0,
      medium: pick(ac, 'Medium')?.count ?? 0,
      hard: pick(ac, 'Hard')?.count ?? 0,
    },
    totals: {
      all: pick(q, 'All')?.count ?? null,
      easy: pick(q, 'Easy')?.count ?? null,
      medium: pick(q, 'Medium')?.count ?? null,
      hard: pick(q, 'Hard')?.count ?? null,
    },
    submissions: { total: totalAll?.submissions ?? null, accepted: acAll?.submissions ?? null },
    acceptance_rate: acceptance,
    contest: c
      ? {
          rating: c.rating != null ? Math.round(c.rating) : null,
          global_ranking: c.globalRanking ?? null,
          attended: c.attendedContestsCount ?? 0,
          top_percentage: c.topPercentage ?? null,
        }
      : null,
    streak: m.userCalendar?.streak ?? null,
    total_active_days: m.userCalendar?.totalActiveDays ?? null,
    calendar,
    recent: (d.recentAcSubmissionList ?? []).map((r: { title: string; titleSlug: string; timestamp: string }) => ({
      title: r.title,
      slug: r.titleSlug,
      timestamp: Number(r.timestamp),
    })),
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })

  let force = false
  try {
    force = (await req.json())?.force === true
  } catch {
    /* empty body is fine */
  }

  // Identify the caller. Anon-key callers resolve to "no user" and are treated as public.
  let isAdmin = false
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (token) {
    const { data } = await admin.auth.getUser(token)
    if (data?.user) {
      const { data: row } = await admin.from('admin_users').select('user_id').eq('user_id', data.user.id).maybeSingle()
      isAdmin = !!row
    }
  }
  if (force && !isAdmin) force = false // only the admin can force a refresh

  const { data: profile } = await admin.from('profiles').select('leetcode_username').limit(1).maybeSingle()
  const username = profile?.leetcode_username?.trim()
  if (!username) return json({ status: 'not_configured', stats: null })

  const { data: existing } = await admin.from('leetcode_stats').select('*').eq('username', username).maybeSingle()

  const now = Date.now()
  const lastAttempt = existing?.last_attempt_at ? Date.parse(existing.last_attempt_at) : 0
  const fetchedAt = existing?.fetched_at ? Date.parse(existing.fetched_at) : 0
  const stale = !existing?.data || now - fetchedAt > STALE_MS
  const throttled = now - lastAttempt < (force ? ADMIN_MIN_GAP_MS : MIN_RETRY_MS)

  if (!(force || stale) || throttled) {
    return json({ status: throttled && (force || stale) ? 'throttled' : 'cached', stats: existing ?? null })
  }

  const attemptAt = new Date().toISOString()
  try {
    const data = await fetchLeetCode(username)
    const { data: saved, error } = await admin
      .from('leetcode_stats')
      .upsert(
        { username, data, last_error: null, last_attempt_at: attemptAt, fetched_at: attemptAt },
        { onConflict: 'username' },
      )
      .select()
      .single()
    if (error) throw error
    return json({ status: 'refreshed', stats: saved })
  } catch (e) {
    const message = e instanceof FetchError ? e.message : 'Unexpected error while refreshing statistics.'
    if (!(e instanceof FetchError)) console.error(e)
    const { data: saved } = await admin
      .from('leetcode_stats')
      .upsert({ username, last_error: message, last_attempt_at: attemptAt }, { onConflict: 'username' })
      .select()
      .single()
    return json({ status: 'error', error: message, stats: saved ?? null })
  }
})
