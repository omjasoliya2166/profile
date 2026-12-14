import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

/** Loads every row of a table for the admin (RLS lets the admin see unpublished rows too). */
export function useRows<T extends { id: string }>(table: string, order: { column: string; ascending?: boolean } = { column: 'display_order' }) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*').order(order.column, { ascending: order.ascending ?? true })
    if (error) setError(error.message)
    else {
      setRows((data ?? []) as T[])
      setError(null)
    }
    setLoading(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, order.column, order.ascending])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload()
  }, [reload])

  return { rows, loading, error, reload }
}

/** Converts a Supabase/Postgres error into something a person can act on. */
export function errMsg(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : 'Unknown error'
  if (/row-level security|permission denied|not authorized/i.test(m)) return 'Not allowed: your account is not authorized for this change.'
  if (/violates check constraint/i.test(m)) return 'One of the values is not valid. Check lengths, URLs and numbers.'
  if (/duplicate key|already exists/i.test(m)) return 'An item with that name already exists.'
  return m
}

/** Re-numbers a list after moving one item up or down, and saves only the rows that changed. */
export async function moveItem<T extends { id: string; display_order: number }>(table: string, list: T[], index: number, dir: -1 | 1) {
  const target = index + dir
  if (target < 0 || target >= list.length) return
  const next = [...list]
  ;[next[index], next[target]] = [next[target], next[index]]
  const updates = next.map((r, i) => ({ id: r.id, order: i + 1, changed: r.display_order !== i + 1 })).filter((u) => u.changed)
  const results = await Promise.all(updates.map((u) => supabase.from(table).update({ display_order: u.order }).eq('id', u.id)))
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}

export const nextOrder = (rows: { display_order: number }[]) => rows.reduce((m, r) => Math.max(m, r.display_order), 0) + 1
