import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

type Theme = 'dark' | 'light'
interface Ctx {
  theme: Theme
  toggle: () => void
  setDefault: (t: Theme) => void
}
const ThemeCtx = createContext<Ctx | null>(null)

function stored(): Theme | null {
  try {
    const t = localStorage.getItem('theme')
    return t === 'light' || t === 'dark' ? t : null
  } catch {
    return null
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => stored() ?? 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0c0c0e' : '#f6f5f2')
  }, [theme])

  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem('theme', next)
      } catch {
        /* storage may be blocked */
      }
      return next
    })
  }, [])

  // Admin-configured default applies only until the visitor makes their own choice.
  const setDefault = useCallback((t: Theme) => {
    if (!stored()) setTheme(t)
  }, [])

  const value = useMemo(() => ({ theme, toggle, setDefault }), [theme, toggle, setDefault])
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
}

export function useTheme() {
  const c = useContext(ThemeCtx)
  if (!c) throw new Error('useTheme must be used inside ThemeProvider')
  return c
}
