import { useEffect } from 'react'
import { usePortfolio } from '../context/PortfolioContext'
import { useTheme } from '../context/ThemeContext'
import { useMeta } from '../hooks/useMeta'
import { isConfigured } from '../lib/supabase'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { About } from '../components/sections/About'
import { Achievements } from '../components/sections/Achievements'
import { Certificates } from '../components/sections/Certificates'
import { Contact } from '../components/sections/Contact'
import { EducationSection } from '../components/sections/Education'
import { Hero } from '../components/sections/Hero'
import { LeetCode } from '../components/sections/LeetCode'
import { Projects } from '../components/sections/Projects'
import { Skills } from '../components/sections/Skills'
import { ErrorState } from '../components/ui/Feedback'
import { SetupNotice } from './SetupNotice'

export default function Home() {
  const { settings, profile, error, reload, loading } = usePortfolio()
  const { setDefault } = useTheme()

  useMeta({
    title: settings?.seo_title,
    description: settings?.seo_description,
    image: profile?.profile_image_url,
  })

  useEffect(() => {
    if (settings?.default_theme) setDefault(settings.default_theme)
  }, [settings?.default_theme, setDefault])

  if (!isConfigured) return <SetupNotice />

  const on = (k: keyof NonNullable<typeof settings>['sections']) => settings?.sections?.[k] !== false

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg">
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        {error ? (
          <div className="wrap pt-40">
            <ErrorState title="Portfolio content could not be loaded" message={error} onRetry={() => void reload()} />
          </div>
        ) : !loading && !profile ? (
          <div className="wrap pt-40">
            <ErrorState title="No profile found" message="The database is reachable but empty. Run supabase/seed.sql, or fill in your profile from /admin." />
          </div>
        ) : (
          <>
            <Hero />
            {on('about') && <About />}
            {on('education') && <EducationSection />}
            {on('skills') && <Skills />}
            {on('projects') && <Projects />}
            {on('certificates') && <Certificates />}
            {on('achievements') && <Achievements />}
            {on('leetcode') && <LeetCode />}
            {on('contact') && <Contact />}
          </>
        )}
      </main>
      <Footer />
    </>
  )
}
