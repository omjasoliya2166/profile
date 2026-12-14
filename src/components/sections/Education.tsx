import { GraduationCap, MapPin } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { formatDate } from '../../lib/validators'
import { EmptyState } from '../ui/Feedback'
import { Reveal } from '../ui/Reveal'
import { SectionShell } from './SectionShell'

export function EducationSection() {
  const { education, loading } = usePortfolio()
  if (!loading && education.length === 0) return null
  return (
    <SectionShell id="education" title="Education" intro="Where I have studied and how I performed.">
      {education.length === 0 ? (
        <EmptyState title="No education added yet" />
      ) : (
        <ol className="relative ml-3 space-y-6 border-l border-line pl-8 sm:ml-5">
          {education.map((e, i) => {
            const range = [formatDate(e.start_date), e.end_date ? formatDate(e.end_date) : e.start_date ? 'Present' : ''].filter(Boolean).join(' to ')
            return (
              <li key={e.id} className="relative">
                <span className="absolute -left-[2.45rem] top-6 grid h-5 w-5 place-items-center rounded-full border border-line bg-bg sm:-left-[2.45rem]" aria-hidden>
                  <span className={`h-2 w-2 rounded-full ${i === 0 ? 'bg-gradient-accent' : 'bg-muted'}`} />
                </span>
                <Reveal delay={i * 0.05}>
                  <article className="grid gap-4 rounded-2xl border border-line bg-surface p-6 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div>
                      <h3 className="font-sans text-lg font-semibold tracking-normal">{e.institution}</h3>
                      {e.qualification && (
                        <p className="mt-1 flex items-center gap-2 text-muted">
                          <GraduationCap className="h-4 w-4" aria-hidden /> {e.qualification}
                        </p>
                      )}
                      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                        {e.location && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5" aria-hidden /> {e.location}
                          </span>
                        )}
                        {range && <span>{range}</span>}
                      </p>
                    </div>
                    {e.score_value && (
                      <div className="sm:text-right">
                        <p className="font-display text-4xl text-gradient">{e.score_value}</p>
                        {e.score_label && <p className="text-xs text-muted">{e.score_label}</p>}
                      </div>
                    )}
                  </article>
                </Reveal>
              </li>
            )
          })}
        </ol>
      )}
    </SectionShell>
  )
}
