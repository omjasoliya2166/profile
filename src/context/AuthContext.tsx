import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isConfigured, supabase } from '../lib/supabase'

interface Ctx {
  user: User | null
  isAdmin: boolean
  loading: boolean
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}
const AuthCtx = createContext<Ctx | null>(null)

/**
 * UI gating only. The real enforcement is Row Level Security: even if someone flips
 * `isAdmin` in devtools, the database rejects every write that is not from the allowlisted admin.
 */
async function checkAdmin(session: Session | null): Promise<boolean> {
  if (!session) return false
  const { data, error } = await supabase.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle()
  return !error && !!data
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(isConfigured)

  useEffect(() => {
    if (!isConfigured) return
    let active = true
    const apply = async (session: Session | null) => {
      const admin = await checkAdmin(session)
      if (!active) return
      setUser(session?.user ?? null)
      setIsAdmin(admin)
      setLoading(false)
    }
    supabase.auth.getSession().then(({ data }) => apply(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // Defer to avoid awaiting Supabase calls inside the auth callback.
      if (event === 'INITIAL_SESSION') return
      setTimeout(() => void apply(session), 0)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return 'Incorrect email or password.'
    const admin = await checkAdmin(data.session)
    if (!admin) {
      await supabase.auth.signOut()
      return 'This account is not authorized to manage the portfolio.'
    }
    setUser(data.user)
    setIsAdmin(true)
    return null
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
    setIsAdmin(false)
  }, [])

  const value = useMemo(() => ({ user, isAdmin, loading, signIn, signOut }), [user, isAdmin, loading, signIn, signOut])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}
