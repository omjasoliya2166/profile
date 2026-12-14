import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, LayoutDashboard, Menu, Moon, Sun, X } from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { useTheme } from '../context/ThemeContext'
import { publicUrl } from '../lib/storage'
import type { SectionKey } from '../lib/types'
import { LinkButton } from './ui/Button'

const LINKS: { id: 'home' | SectionKey; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'leetcode', label: 'LeetCode' },
  { id: 'contact', label: 'Contact' },
]

export function useResumeLink() {
  const { profile } = usePortfolio()
  if (!profile?.resume_url) return null
  return profile.resume_path ? publicUrl('resumes', profile.resume_path, 'Om-Jasoliya-Resume.pdf') : profile.resume_url
}

export function Navbar() {
  const { profile, settings } = usePortfolio()
  const { theme, toggle } = useTheme()
  const resume = useResumeLink()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('home')

  const links = LINKS.filter((l) => l.id === 'home' || settings?.sections?.[l.id as SectionKey] !== false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const els = links.map((l) => document.getElementById(l.id)).filter((e): e is HTMLElement => !!e)
    if (!els.length) return
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [links.map((l) => l.id).join()])

  const name = profile?.full_name ?? 'Om Jasoliya'

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled || open ? 'glass' : 'border-b border-transparent'}`}>
      <nav className="wrap flex h-16 items-center justify-between" aria-label="Primary">
        <a href="#home" className="font-display text-2xl tracking-tight" aria-label={`${name}, back to top`}>
          {name}
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <li key={l.id}>
              <a
                href={`#${l.id}`}
                aria-current={active === l.id ? 'true' : undefined}
                className={`rounded-full px-3 py-1.5 text-[13px] transition-colors ${active === l.id ? 'bg-fg/10 text-fg' : 'text-muted hover:text-fg'}`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition hover:text-fg">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {resume && (
            <LinkButton href={resume} small className="hidden sm:inline-flex" icon={<Download className="h-3.5 w-3.5" />}>
              Download resume
            </LinkButton>
          )}
          <LinkButton href="/admin" small variant="ghost" className="hidden sm:inline-flex" icon={<LayoutDashboard className="h-3.5 w-3.5" />}>
            Manage
          </LinkButton>
          <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Open menu'} className="grid h-9 w-9 place-items-center rounded-full border border-line lg:hidden">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div id="mobile-nav" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden lg:hidden">
            <ul className="wrap flex flex-col pb-5">
              {links.map((l) => (
                <li key={l.id}>
                  <a href={`#${l.id}`} onClick={() => setOpen(false)} className="block border-b border-line py-3 text-lg">
                    {l.label}
                  </a>
                </li>
              ))}
              <li className="pt-4">
                <LinkButton href="/admin" className="w-full" icon={<LayoutDashboard className="h-4 w-4" />}>
                  Manage portfolio
                </LinkButton>
              </li>
              {resume && (
                <li className="pt-4">
                  <LinkButton href={resume} className="w-full" icon={<Download className="h-4 w-4" />}>
                    Download resume
                  </LinkButton>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
