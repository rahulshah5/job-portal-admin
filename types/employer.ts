import type { Status } from '~/utils/pipeline'

export type JobStatus = 'draft' | 'pending_review' | 'published' | 'paused' | 'expired' | 'closed' | 'rejected'

export interface ScreeningQuestion {
  id?: number
  question: string
  type: 'text' | 'yes_no' | 'single_choice' | 'multi_choice'
  options: string[] | null
  is_required: boolean
}

export interface EmployerJob {
  id: number
  slug: string
  title: string
  category_id: number | null
  industry_id: number | null
  type: string | null
  work_mode: string | null
  city: string | null
  country: string | null
  salary_min: number | null
  salary_max: number | null
  salary_currency: string | null
  salary_hidden: boolean
  experience_level: string | null
  min_experience_years: number | null
  education_level: string | null
  vacancies: number | null
  deadline: string | null
  description: string | null
  responsibilities: string | null
  requirements: string | null
  benefits: string | null
  cv_required: boolean
  cover_letter_required: boolean
  skills?: string[]
  screening_questions?: ScreeningQuestion[]
  status: JobStatus
  moderation_note: string | null
  views_count: number
  applications_count: number
  is_editable: boolean
  published_at: string | null
  expires_at: string | null
  created_at: string | null
  updated_at: string | null
  url: string
}

export interface DashboardStats {
  total_jobs: number
  active_jobs: number
  expired_jobs: number
  total_applications: number
  new_applications: number
  shortlisted: number
  selected: number
  interviews: number
  /** null = unlimited plan */
  remaining_job_credits: number | null
  subscription: { plan: string; status: 'active' | 'free'; ends_at: string | null }
}

export interface EmployerDashboard {
  stats: DashboardStats
  recent_applications: Array<{ id: number; job_title: string | null; candidate_name: string | null; status: string; applied_at: string | null }>
  analytics: {
    applications_over_time: Array<{ date: string; count: number }>
    hiring_funnel: Array<{ status: string; count: number }>
    job_performance: Array<{ job_id: number; title: string; views: number; applications: number; conversion: number }>
    candidate_sources: Array<{ source: string | null; count: number }>
  } | null
  analytics_locked: boolean
}

export interface ApplicantCandidate {
  /** Candidate USER id (what POST /conversations takes). */
  id: number
  name: string
  title: string | null
  city: string | null
  experience_years: number
  photo_url: string | null
  top_skills: string[]
}

export interface ApplicantListItem {
  id: number
  status: Status
  applied_at: string | null
  rating: number | null
  tags: Array<{ id: number; name: string }>
  candidate: ApplicantCandidate
  [k: string]: unknown
}

export interface ApplicantNote { id: number; body: string; author_id: number; author: string | null; created_at: string | null }

export interface ApplicantDetail extends ApplicantListItem {
  profile: {
    summary: string | null
    skills: Array<{ name: string; level: string | null; years_experience: number | null }>
    educations: Array<Record<string, unknown>>
    experiences: Array<Record<string, unknown>>
    certifications: Array<Record<string, unknown>>
    languages: Array<Record<string, unknown>>
    links: Array<Record<string, unknown>>
  }
  cover_letter: string | null
  portfolio_url: string | null
  rejection_reason: string | null
  source: string | null
  answers: Array<{ question: string | null; answer: string | null }>
  documents: Array<{ id: number; name: string }>
  history: Array<{ from: string | null; to: string; note: string | null; at: string | null }>
  notes: ApplicantNote[]
  contact: { email: string; phone: string | null }
  resume: { name: string | null } | null
}

export interface TalentCardItem {
  profile_id: number
  /** Candidate USER id. */
  candidate_id: number
  name: string
  title: string | null
  city: string | null
  experience_years: number
  expected_salary: { min: number | null; max: number | null; currency: string } | null
  availability: string | null
  top_skills: string[]
  photo_url: string | null
  pool_ids: number[]
  note?: string | null
}

export interface TalentPool { id: number; name: string; created_at: string | null; candidates_count?: number }

export interface TalentFilterState {
  q: string
  skills: string[]
  skills_match: 'all' | 'any'
  title: string
  city: string
  experience_min: number | null
  experience_max: number | null
  education: string
  salary_max: number | null
  industry: string
  availability: string[]
}

export interface Taxonomy { id: number; name: string; slug: string }
