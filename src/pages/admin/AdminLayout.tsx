import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Award, BookOpen, ExternalLink, FileText, GraduationCap, LayoutDashboard, LogOut, Mail, Menu, Settings, Sparkles, Trophy, User, X, Wrench } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { LeetcodeIcon } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/profile', label: 'Profile', icon: User },
  { to: '/admin/projects', label: 'Projects', icon: Sparkles },
  { to: '/admin/certificates', label: 'Certificates', icon: Award },
  { to: '/admin/skills', label: 'Skills', icon: Wrench },
  { to: '/admin/achievements', label: 'Achievements', icon: Trophy },
  { to: '/admin/education', label: 'Education', icon: GraduationCap },
  { to: '/admin/leetcode', label: 'LeetCode', icon: LeetcodeIcon },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/resume', label: 'Resume', icon: FileText },
  { to: '/admin/settings', label: 'Website settings', icon: Settings },
]

export default function AdminLayout() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-0.5 p-3">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive ? 'bg-fg/10 text-fg' : 'text-muted hover:bg-fg/5 hover:text-fg'}`}>
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-line px-5">
          <BookOpen className="h-5 w-5 text-cyan" aria-hidden />
          <span className="font-display text-xl">Portfolio admin</span>
        </div>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="border-t border-line p-4 text-xs text-muted">
          <p className="mb-3 truncate" title={user?.email}>{user?.email}</p>
          <Button variant="ghost" small className="w-full" onClick={() => void signOut()} icon={<LogOut className="h-3.5 w-3.5" />}>Sign out</Button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur sm:px-8">
          <button className="grid h-9 w-9 place-items-center rounded-lg border border-line lg:hidden" onClick={() => setOpen(true)} aria-label="Open admin menu"><Menu className="h-4 w-4" /></button>
          <span className="font-display text-xl lg:hidden">Admin</span>
          <a href="/" target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">View site <ExternalLink className="h-3.5 w-3.5" /></a>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10"><Outlet /></main>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <span className="font-display text-xl">Portfolio admin</span>
              <button onClick={() => setOpen(false)} aria-label="Close admin menu"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
            <div className="border-t border-line p-4">
              <Button variant="ghost" small className="w-full" onClick={() => void signOut()} icon={<LogOut className="h-3.5 w-3.5" />}>Sign out</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
