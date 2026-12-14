import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isConfigured, supabase } from '../lib/supabase'
import type {
  Achievement,
  Certificate,
  Education,
  Profile,
  Project,
  SiteSettings,
  Skill,
  SkillCategory,
} from '../lib/types'

interface Data {
  profile: Profile | null
  settings: SiteSettings | null
  categories: SkillCategory[]
  skills: Skill[]
  projects: Project[]
  certificates: Certificate[]
  education: Education[]
  achievements: Achievement[]
}

interface Ctx extends Data {
  loading: boolean
  error: string | null
  reload: () => Promise<void>
}

const EMPTY: Data = {
  profile: null,
  settings: null,
  categories: [],
  skills: [],
  projects: [],
  certificates: [],
  education: [],
  achievements: [],
}

const PortfolioCtx = createContext<Ctx | null>(null)

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(EMPTY)
  const [loading, setLoading] = useState(isConfigured)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!isConfigured) return
    try {
      const [p, s, c, sk, pr, ce, ed, ac] = await Promise.all([
        supabase.from('profiles').select('*').limit(1).maybeSingle(),
        supabase.from('site_settings').select('*').limit(1).maybeSingle(),
        supabase.from('skill_categories').select('*').order('display_order'),
        supabase.from('skills').select('*').order('display_order'),
        supabase.from('projects').select('*').eq('is_published', true).order('display_order'),
        supabase.from('certificates').select('*').eq('is_published', true).order('issue_date', { ascending: false, nullsFirst: false }),
        supabase.from('education').select('*').order('display_order'),
        supabase.from('achievements').select('*').order('display_order'),
      ])
      const failed = [p, s, c, sk, pr, ce, ed, ac].find((r) => r.error)
      if (failed?.error) throw new Error(failed.error.message)
      setData({
        profile: p.data as Profile | null,
        settings: s.data as SiteSettings | null,
        categories: (c.data ?? []) as SkillCategory[],
        skills: (sk.data ?? []) as Skill[],
        projects: (pr.data ?? []) as Project[],
        certificates: (ce.data ?? []) as Certificate[],
        education: (ed.data ?? []) as Education[],
        achievements: (ac.data ?? []) as Achievement[],
      })
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load portfolio content.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload()
  }, [reload])

  const value = useMemo(() => ({ ...data, loading, error, reload }), [data, loading, error, reload])
  return <PortfolioCtx.Provider value={value}>{children}</PortfolioCtx.Provider>
}

export function usePortfolio() {
  const c = useContext(PortfolioCtx)
  if (!c) throw new Error('usePortfolio must be used inside PortfolioProvider')
  return c
}
