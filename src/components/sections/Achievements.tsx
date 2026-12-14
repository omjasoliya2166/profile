import { Award } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { EmptyState } from '../ui/Feedback'
import { Reveal } from '../ui/Reveal'
import { SectionShell } from './SectionShell'

export function Achievements() {
  const { achievements, loading } = usePortfolio()
  if (!loading && achievements.length === 0) return null
  return (
    <SectionShell id="achievements" title="Achievements" intro="Exam results and memberships.">
      {achievements.length === 0 ? (
        <EmptyState title="No achievements yet" />
      ) : (
        <ul className="grid gap-4 md:grid-cols-3">
          {achievements.map((a, i) => (
            <li key={a.id}>
              <Reveal delay={i * 0.07} className="h-full">
                <div className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6">
                <Award className="mb-5 h-6 w-6 text-violet" aria-hidden />
                <p className="font-display text-2xl leading-snug">{a.title}</p>
                {a.description && <p className="mt-3 text-sm text-muted">{a.description}</p>}
                {a.image_url && <img src={a.image_url} alt="" loading="lazy" decoding="async" className="mt-4 rounded-lg border border-line" />}
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </SectionShell>
  )
}
