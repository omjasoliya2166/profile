import type { ReactNode } from 'react'
import { Reveal } from '../ui/Reveal'

interface Props {
  id: string
  title: string
  intro?: string
  children: ReactNode
}

/** Shared frame: hairline rule, serif heading on the left, short intro on the right. */
export function SectionShell({ id, title, intro, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="py-20 sm:py-28">
      <div className="wrap">
        <Reveal>
          <div className="mb-12 grid gap-4 border-t border-line pt-8 md:grid-cols-[1fr_minmax(0,26rem)] md:items-end">
            <h2 id={`${id}-title`} className="text-5xl leading-[1.02] sm:text-6xl">
              {title}
            </h2>
            {intro && <p className="text-[15px] leading-relaxed text-muted">{intro}</p>}
          </div>
        </Reveal>
        {children}
      </div>
    </section>
  )
}
