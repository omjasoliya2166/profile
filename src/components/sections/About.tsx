import { Brain, Code2, Layers, Network, Puzzle } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { Reveal } from '../ui/Reveal'
import { SectionShell } from './SectionShell'

const INTERESTS = [
  { icon: Code2, label: 'Software development' },
  { icon: Layers, label: 'Full stack development' },
  { icon: Puzzle, label: 'Data structures and algorithms' },
  { icon: Brain, label: 'Artificial intelligence and machine learning' },
  { icon: Network, label: 'System design' },
]

export function About() {
  const { profile } = usePortfolio()
  if (!profile) return null
  return (
    <SectionShell id="about" title="About me" intro="What I work on and what I am learning next.">
      <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <Reveal>
          <div className="space-y-5 font-display text-2xl leading-[1.45] text-fg/90 sm:text-[1.7rem]">
            {profile.about.split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <h3 className="mb-4 font-sans text-sm font-medium text-muted">Areas of interest</h3>
          <ul className="divide-y divide-line border-y border-line">
            {INTERESTS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-4 py-4">
                <Icon className="h-5 w-5 shrink-0 text-cyan" aria-hidden />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </SectionShell>
  )
}
