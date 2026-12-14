export interface Profile {
  id: string
  full_name: string
  title: string
  hero_intro: string
  about: string
  email: string | null
  linkedin_url: string | null
  github_url: string | null
  leetcode_username: string | null
  profile_image_url: string | null
  profile_image_path: string | null
  resume_url: string | null
  resume_path: string | null
  resume_updated_at: string | null
  updated_at: string
}

export type SectionKey =
  | 'about'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certificates'
  | 'achievements'
  | 'leetcode'
  | 'contact'

export interface SiteSettings {
  id: string
  seo_title: string
  seo_description: string
  default_theme: 'dark' | 'light'
  hero_primary_cta: string
  sections: Record<SectionKey, boolean>
  updated_at: string
}

export interface SkillCategory {
  id: string
  name: string
  display_order: number
}

export interface Skill {
  id: string
  category_id: string
  name: string
  icon: string | null
  proficiency: number | null
  display_order: number
}

export interface Project {
  id: string
  title: string
  description: string
  features: string[]
  technologies: string[]
  github_url: string | null
  live_url: string | null
  image_url: string | null
  image_path: string | null
  is_featured: boolean
  is_published: boolean
  display_order: number
  project_date: string | null
  created_at: string
}

export interface Certificate {
  id: string
  title: string
  issuer: string
  issue_date: string | null
  description: string
  category: string
  file_url: string
  file_path: string
  file_type: 'image' | 'pdf'
  thumbnail_url: string | null
  thumbnail_path: string | null
  is_published: boolean
  display_order: number
}

export interface Education {
  id: string
  institution: string
  qualification: string | null
  score_label: string | null
  score_value: string | null
  location: string | null
  start_date: string | null
  end_date: string | null
  display_order: number
}

export interface Achievement {
  id: string
  title: string
  description: string
  image_url: string | null
  image_path: string | null
  display_order: number
}

export interface ContactMessage {
  id: string
  name: string
  email: string
  subject: string
  message: string
  is_read: boolean
  created_at: string
}

export interface LeetCodeData {
  username: string
  ranking: number | null
  solved: { all: number; easy: number; medium: number; hard: number }
  totals: { all: number | null; easy: number | null; medium: number | null; hard: number | null }
  submissions: { total: number | null; accepted: number | null }
  acceptance_rate: number | null
  contest: {
    rating: number | null
    global_ranking: number | null
    attended: number
    top_percentage: number | null
  } | null
  streak: number | null
  total_active_days: number | null
  calendar: Record<string, number>
  recent: { title: string; slug: string; timestamp: number }[]
}

export interface LeetCodeRow {
  id: string
  username: string
  data: LeetCodeData | null
  last_error: string | null
  last_attempt_at: string | null
  fetched_at: string | null
}

export interface LeetCodeResponse {
  status: 'cached' | 'refreshed' | 'throttled' | 'error' | 'not_configured'
  error?: string
  stats: LeetCodeRow | null
}
