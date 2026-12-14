import { motion, useReducedMotion } from 'framer-motion'
import { usePortfolio } from '../../context/PortfolioContext'
import { SkillIcon } from '../../lib/icons'
import { EmptyState, Skeleton } from '../ui/Feedback'
import { Reveal } from '../ui/Reveal'
import { SectionShell } from './SectionShell'

export function Skills() {
  const { categories, skills, loading } = usePortfolio()
  const reduce = useReducedMotion()
  const groups = categories.map((c) => ({ ...c, items: skills.filter((s) => s.category_id === c.id) })).filter((g) => g.items.length)

  return (
    <SectionShell id="skills" title="Technical skills" intro="Languages, frameworks and tools I work with, grouped by what they are used for.">
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <EmptyState title="No skills added yet" hint="Skills are managed from the admin dashboard." />
      ) : (
        <div className="divide-y divide-line border-y border-line">
          {groups.map((g) => (
            <Reveal key={g.id}>
              <div className="grid gap-5 py-8 md:grid-cols-[14rem_1fr]">
                <h3 className="font-sans text-base font-semibold tracking-normal">{g.name}</h3>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {g.items.map((s) => (
                    <motion.li
                      key={s.id}
                      whileHover={reduce ? undefined : { y: -3 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                      className="group rounded-xl border border-line bg-surface px-4 py-3 transition-colors hover:border-cyan/50"
                    >
                      <div className="flex items-center gap-3">
                        <SkillIcon name={s.icon} className="h-[18px] w-[18px] shrink-0 text-muted transition-colors group-hover:text-cyan" />
                        <span className="text-sm font-medium">{s.name}</span>
                      </div>
                      {s.proficiency != null && (
                        <div className="mt-3" role="meter" aria-label={`${s.name} proficiency`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.proficiency}>
                          <div className="h-1 overflow-hidden rounded-full bg-fg/10">
                            <motion.div
                              className="h-full rounded-full bg-gradient-accent"
                              initial={reduce ? false : { width: 0 }}
                              whileInView={{ width: `${s.proficiency}%` }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.9, ease: 'easeOut' }}
                              style={reduce ? { width: `${s.proficiency}%` } : undefined}
                            />
                          </div>
                          <p className="mt-1 text-right text-[11px] text-muted">{s.proficiency}%</p>
                        </div>
                      )}
                    </motion.li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </SectionShell>
  )
}
