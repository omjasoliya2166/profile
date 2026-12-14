import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, Download, Mail } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { GithubIcon, LinkedinIcon } from '../ui/Brand'
import { LinkButton } from '../ui/Button'
import { Skeleton } from '../ui/Feedback'
import { useResumeLink } from '../Navbar'

export function Hero() {
  const { profile, settings, loading } = usePortfolio()
  const resume = useResumeLink()
  const reduce = useReducedMotion()

  if (loading || !profile) {
    return (
      <section id="home" className="pt-36 pb-24">
        <div className="wrap space-y-5">
          <Skeleton className="h-24 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-24 w-full max-w-xl" />
        </div>
      </section>
    )
  }

  const words = profile.full_name.split(' ')
  const enter = (i: number) =>
    reduce ? {} : { initial: { y: '110%' }, animate: { y: 0 }, transition: { duration: 0.9, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] as const } }
  const fade = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d } })

  const initials = words.map((w) => w[0]).join('').slice(0, 2)

  return (
    <section id="home" className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="hero-grid absolute inset-0 -z-10 opacity-60" aria-hidden />
      <div className="absolute -right-32 -top-24 -z-10 h-[34rem] w-[34rem] animate-drift rounded-full bg-gradient-accent opacity-[0.16] blur-3xl" aria-hidden />

      <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-[clamp(3.6rem,11vw,9rem)] leading-[0.92]" aria-label={profile.full_name}>
            {words.map((w, i) => (
              <span key={i}>
                <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <motion.span className="inline-block" {...enter(i)}>
                    {w}
                  </motion.span>
                </span>
                {i < words.length - 1 ? ' ' : null}
              </span>
            ))}
          </h1>

          <motion.p className="mt-6 max-w-xl text-lg text-fg/90" {...fade(0.5)}>
            {profile.title.split('|').map((part, i, all) => (
              <span key={i} className="sm:whitespace-nowrap">
                {part.trim()}
                {i < all.length - 1 && ' '}
                {i < all.length - 1 && <span className="text-muted">|</span>}
                {i < all.length - 1 && ' '}
              </span>
            ))}
          </motion.p>
          <motion.p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted" {...fade(0.62)}>
            {profile.hero_intro}
          </motion.p>

          <motion.div className="mt-9 flex flex-wrap items-center gap-3" {...fade(0.74)}>
            {settings?.sections?.projects !== false && (
              <LinkButton href="#projects" icon={<ArrowDown className="h-4 w-4" />}>
                {settings?.hero_primary_cta || 'View my projects'}
              </LinkButton>
            )}
            {resume && (
              <LinkButton href={resume} variant="ghost" icon={<Download className="h-4 w-4" />}>
                Download resume
              </LinkButton>
            )}
            {settings?.sections?.contact !== false && (
              <LinkButton href="#contact" variant="ghost" icon={<Mail className="h-4 w-4" />}>
                Contact me
              </LinkButton>
            )}
          </motion.div>

          <motion.div className="mt-8 flex items-center gap-3 text-muted" {...fade(0.86)}>
            {profile.github_url && (
              <a href={profile.github_url} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile" className="grid h-10 w-10 place-items-center rounded-full border border-line transition hover:border-fg/50 hover:text-fg">
                <GithubIcon className="h-[18px] w-[18px]" />
              </a>
            )}
            {profile.linkedin_url && (
              <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile" className="grid h-10 w-10 place-items-center rounded-full border border-line transition hover:border-fg/50 hover:text-fg">
                <LinkedinIcon className="h-[18px] w-[18px]" />
              </a>
            )}
          </motion.div>
        </div>

        <motion.div className="relative mx-auto w-full max-w-sm lg:max-w-none" {...(reduce ? {} : { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.9, delay: 0.3 } })}>
          <div className="absolute -inset-px rounded-[2rem] bg-gradient-accent opacity-40 blur-[1px]" aria-hidden />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-line bg-surface">
            {profile.profile_image_url ? (
              <img src={profile.profile_image_url} alt={`Portrait of ${profile.full_name}`} width={640} height={800} fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center" role="img" aria-label="Profile image placeholder">
                <span className="font-display text-[9rem] italic text-gradient">{initials}</span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
