import { motion, useReducedMotion } from 'framer-motion'
import { ExternalLink, Star } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import type { Project } from '../../lib/types'
import { formatDate } from '../../lib/validators'
import { GithubIcon } from '../ui/Brand'
import { LinkButton } from '../ui/Button'
import { EmptyState, Skeleton } from '../ui/Feedback'
import { Reveal } from '../ui/Reveal'
import { SectionShell } from './SectionShell'

function Thumb({ p }: { p: Project }) {
  if (p.image_url) {
    return <img src={p.image_url} alt={`${p.title} screenshot`} loading="lazy" decoding="async" width={800} height={450} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
  }
  return (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-violet/20 via-surface to-cyan/20" role="img" aria-label={`${p.title} (no thumbnail)`}>
      <span className="font-display text-6xl italic text-fg/70">{p.title.split(' ').map((w) => w[0]).join('').slice(0, 3)}</span>
    </div>
  )
}

export function Projects() {
  const { projects, loading } = usePortfolio()
  const reduce = useReducedMotion()

  return (
    <SectionShell id="projects" title="Projects" intro="Applications I have built end to end, with the stack and features behind each one.">
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-96" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState title="No projects published yet" hint="Projects appear here once they are added in the admin dashboard." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {projects.map((p, i) => (
            <Reveal key={p.id} delay={(i % 2) * 0.08}>
              <motion.article whileHover={reduce ? undefined : { y: -4 }} transition={{ duration: 0.25 }} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-fg/30">
                <div className="relative aspect-video overflow-hidden border-b border-line">
                  <Thumb p={p} />
                  {p.is_featured && (
                    <span className="glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs">
                      <Star className="h-3 w-3 fill-current text-cyan" aria-hidden /> Featured
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-3xl">{p.title}</h3>
                    {p.project_date && (
                      <time dateTime={p.project_date} className="shrink-0 text-xs text-muted">
                        {formatDate(p.project_date)}
                      </time>
                    )}
                  </div>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{p.description}</p>

                  {p.features.length > 0 && (
                    <ul className="mt-4 grid gap-x-4 gap-y-1.5 text-sm text-fg/85 sm:grid-cols-2">
                      {p.features.map((f) => (
                        <li key={f} className="flex gap-2">
                          <span className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-cyan" aria-hidden />
                          {f}
                        </li>
                      ))}
                    </ul>
                  )}

                  {p.technologies.length > 0 && (
                    <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Technologies used">
                      {p.technologies.map((t) => (
                        <li key={t} className="chip">
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}

                  {(p.live_url || p.github_url) && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-6">
                      {p.live_url && (
                        <LinkButton href={p.live_url} external small icon={<ExternalLink className="h-3.5 w-3.5" />}>
                          Live demo
                        </LinkButton>
                      )}
                      {p.github_url && (
                        <LinkButton href={p.github_url} external small variant="ghost" icon={<GithubIcon className="h-3.5 w-3.5" />}>
                          GitHub
                        </LinkButton>
                      )}
                    </div>
                  )}
                </div>
              </motion.article>
            </Reveal>
          ))}
        </div>
      )}
    </SectionShell>
  )
}
