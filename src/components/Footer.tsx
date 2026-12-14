import { ArrowUp } from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { GithubIcon, LinkedinIcon } from './ui/Brand'

export function Footer() {
  const { profile, settings } = usePortfolio()
  const name = profile?.full_name ?? 'Om Jasoliya'
  const on = (k: keyof NonNullable<typeof settings>['sections']) => settings?.sections?.[k] !== false
  const links = [
    on('about') && ['About', '#about'],
    on('skills') && ['Skills', '#skills'],
    on('projects') && ['Projects', '#projects'],
    on('certificates') && ['Certificates', '#certificates'],
    on('leetcode') && ['LeetCode', '#leetcode'],
    on('contact') && ['Contact', '#contact'],
  ].filter(Boolean) as [string, string][]

  return (
    <footer className="border-t border-line py-12">
      <div className="wrap flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-3xl">{name}</p>
          <p className="mt-1 text-sm text-muted">© {new Date().getFullYear()} {name}. All rights reserved.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          {links.map(([l, h]) => (
            <a key={h} href={h} className="hover:text-fg">{l}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {profile?.github_url && (
            <a href={profile.github_url} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted hover:text-fg"><GithubIcon className="h-[18px] w-[18px]" /></a>
          )}
          {profile?.linkedin_url && (
            <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted hover:text-fg"><LinkedinIcon className="h-[18px] w-[18px]" /></a>
          )}
          <a href="#home" aria-label="Back to top" className="grid h-10 w-10 place-items-center rounded-full bg-fg text-bg hover:opacity-85"><ArrowUp className="h-4 w-4" /></a>
        </div>
      </div>
    </footer>
  )
}
