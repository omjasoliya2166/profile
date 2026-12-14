import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { isConfigured } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Feedback'
import { SetupNotice } from '../SetupNotice'
import AdminAchievements from './AdminAchievements'
import AdminCertificates from './AdminCertificates'
import AdminEducation from './AdminEducation'
import AdminLayout from './AdminLayout'
import AdminLeetCode from './AdminLeetCode'
import AdminLogin from './AdminLogin'
import AdminMessages from './AdminMessages'
import AdminOverview from './AdminOverview'
import AdminProfile from './AdminProfile'
import AdminProjects from './AdminProjects'
import AdminResume from './AdminResume'
import AdminSettings from './AdminSettings'
import AdminSkills from './AdminSkills'

/** UI guard. Real protection is Row Level Security: unauthorized users cannot read or write admin data. */
function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading, signOut } = useAuth()
  if (loading) return <div className="mx-auto max-w-3xl p-10"><Skeleton className="h-64" /></div>
  if (!user) return <Navigate to="/admin/login" replace />
  if (!isAdmin) {
    return (
      <main className="grid min-h-screen place-items-center px-6 text-center">
        <div className="max-w-sm">
          <ShieldAlert className="mx-auto mb-4 h-8 w-8 text-danger" aria-hidden />
          <h1 className="text-4xl">Access denied</h1>
          <p className="mt-2 text-sm text-muted">This account is not authorized to manage the portfolio.</p>
          <Button className="mt-6" onClick={() => void signOut()}>Sign out</Button>
        </div>
      </main>
    )
  }
  return <>{children}</>
}

export default function AdminApp() {
  useEffect(() => {
    document.title = 'Admin | Portfolio'
    const m = document.createElement('meta')
    m.name = 'robots'
    m.content = 'noindex, nofollow'
    document.head.appendChild(m)
    return () => m.remove()
  }, [])

  if (!isConfigured) return <SetupNotice />

  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<AdminOverview />} />
        <Route path="profile" element={<AdminProfile />} />
        <Route path="projects" element={<AdminProjects />} />
        <Route path="certificates" element={<AdminCertificates />} />
        <Route path="skills" element={<AdminSkills />} />
        <Route path="achievements" element={<AdminAchievements />} />
        <Route path="education" element={<AdminEducation />} />
        <Route path="leetcode" element={<AdminLeetCode />} />
        <Route path="messages" element={<AdminMessages />} />
        <Route path="resume" element={<AdminResume />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}
