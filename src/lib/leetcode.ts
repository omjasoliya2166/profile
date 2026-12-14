import { supabase } from './supabase'
import type { LeetCodeData, LeetCodeResponse, LeetCodeRow } from './types'

type JsonRecord = Record<string, unknown>

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isNullableNumber = (value: unknown): value is number | null => value === null || isNumber(value)

/** Cached JSON can outlive schema changes; validate it before rendering nested fields. */
export function isLeetCodeData(value: unknown): value is LeetCodeData {
  if (!isRecord(value) || typeof value.username !== 'string') return false

  const { solved, totals, submissions, contest, calendar, recent } = value
  if (
    !isRecord(solved) ||
    !['all', 'easy', 'medium', 'hard'].every((key) => isNumber(solved[key])) ||
    !isRecord(totals) ||
    !['all', 'easy', 'medium', 'hard'].every((key) => isNullableNumber(totals[key])) ||
    !isRecord(submissions) ||
    !isNullableNumber(submissions.total) ||
    !isNullableNumber(submissions.accepted) ||
    !isNullableNumber(value.ranking) ||
    !isNullableNumber(value.acceptance_rate) ||
    !isNullableNumber(value.streak) ||
    !isNullableNumber(value.total_active_days) ||
    !isRecord(calendar) ||
    !Object.values(calendar).every(isNumber) ||
    !Array.isArray(recent) ||
    !recent.every((item) =>
      isRecord(item) &&
      typeof item.title === 'string' &&
      typeof item.slug === 'string' &&
      isNumber(item.timestamp),
    )
  ) {
    return false
  }

  return contest === null || (
    isRecord(contest) &&
    isNullableNumber(contest.rating) &&
    isNullableNumber(contest.global_ranking) &&
    isNumber(contest.attended) &&
    isNullableNumber(contest.top_percentage)
  )
}

/** Reads the cached row straight from the table (fast, works even if the function is down). */
export async function readCachedStats(username: string): Promise<LeetCodeRow | null> {
  const { data } = await supabase.from('leetcode_stats').select('*').eq('username', username).maybeSingle()
  return (data as LeetCodeRow | null) ?? null
}

/**
 * Asks the Edge Function to refresh when the cache is stale. Only an authenticated admin can force it;
 * the function ignores `force` for everyone else.
 */
export async function syncStats(force = false): Promise<LeetCodeResponse> {
  const { data, error } = await supabase.functions.invoke<LeetCodeResponse>('leetcode-sync', { body: { force } })
  if (error) {
    return { status: 'error', error: 'The statistics service is not reachable right now. It may not be deployed yet.', stats: null }
  }
  return data as LeetCodeResponse
}
