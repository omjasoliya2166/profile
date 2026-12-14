import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Clock, Mail, Sparkles, Trophy, Wrench } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { errMsg } from '../../hooks/useRows'
import { Card, PageHeader } from '../../components/admin/parts'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'

interface Overview {
  projects: number
  certificates: number
  skills: number
  achievements: number
  messages: number
  unread_messages: number
  last_update: string | null
}

export default function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.rpc('admin_overview').then(({ data, error }) => {
      if (error) setError(errMsg(error))
      else setData(data as Overview)
    })
  }, [])

  const cards = data && [
    { label: 'Projects', value: data.projects, icon: Sparkles, to: '/admin/projects' },
    { label: 'Certificates', value: data.certificates, icon: Award, to: '/admin/certificates' },
    { label: 'Skills', value: data.skills, icon: Wrench, to: '/admin/skills' },
    { label: 'Achievements', value: data.achievements, icon: Trophy, to: '/admin/achievements' },
    { label: 'Contact messages', value: data.messages, icon: Mail, to: '/admin/messages', note: data.unread_messages ? `${data.unread_messages} unread` : 'All read' },
  ]

  return (
    <>
      <PageHeader title="Overview" description="A snapshot of your portfolio content." />
      {error ? (
        <ErrorState message={error} />
      ) : !cards ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ label, value, icon: Icon, to, note }) => (
            <Link key={label} to={to} className="group rounded-2xl border border-line bg-surface p-5 transition hover:border-fg/30">
              <div className="flex items-center justify-between text-muted"><span className="text-sm">{label}</span><Icon className="h-4 w-4 transition group-hover:text-cyan" aria-hidden /></div>
              <p className="mt-3 font-display text-6xl leading-none">{value}</p>
              {note && <p className="mt-2 text-xs text-muted">{note}</p>}
            </Link>
          ))}
          <Card className="p-5">
            <div className="flex items-center justify-between text-muted"><span className="text-sm">Last portfolio update</span><Clock className="h-4 w-4" aria-hidden /></div>
            <p className="mt-3 font-display text-3xl leading-tight">
              {data.last_update ? new Date(data.last_update).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'No updates yet'}
            </p>
          </Card>
        </div>
      )}
    </>
  )
}
