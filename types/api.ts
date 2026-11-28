import type { Interview } from '~/types/interviews'

export type UserRole = 'candidate' | 'employer' | 'admin'

export interface User {
  id: number
  name: string
  email: string
  phone: string | null
  role: UserRole
  status: 'active' | 'pending_approval' | 'suspended' | 'deactivated'
  email_verified: boolean
  two_factor_enabled: boolean
  company: { id: number; name: string; slug: string; approval_status: 'pending' | 'approved' | 'rejected' | 'suspended'; is_verified: boolean } | null
}

export interface ApiError {
  status: number
  message: string
  errors: Record<string, string[]>
}

export interface Session { id: number; name: string; last_used_at: string | null; created_at: string; current: boolean }

export interface JobCompany {
  name: string
  slug: string
  logo_url: string | null
  is_verified: boolean
}

export interface JobListItem {
  id: number
  slug: string
  title: string
  company: JobCompany
  city: string | null
  country: string | null
  work_mode: string
  type: string
  experience_level: string | null
  salary: { min: number | null, max: number | null, currency: string } | null
  published_at: string | null
  deadline: string | null
  skills: string[]
  is_featured: boolean
  /** Paid-placement disclosure (spec §29): "Featured", "Sponsored" or null. */
  label?: string | null
  is_urgent?: boolean
  is_highlighted?: boolean
  saved?: boolean
}

export interface JobDetail extends Omit<JobListItem, 'company'> {
  company: JobCompany & { description: string | null, website: string | null, city: string | null, benefits: string[] | null, industry: string | null }
  description: string
  responsibilities: string | null
  requirements: string | null
  benefits: string | null
  vacancies: number
  education_level: string | null
  min_experience_years: number
  cv_required: boolean
  cover_letter_required: boolean
  screening_questions: Array<{ id: number, question: string, type: string, options: string[] | null, is_required: boolean }>
  is_open: boolean
  has_applied?: boolean
  url: string
}

export interface Application {
  id: number
  status: string
  applied_at: string | null
  viewed_at: string | null
  status_changed_at: string | null
  cover_letter: string | null
  portfolio_url: string | null
  cv_original_name: string | null
  job: { id: number, slug: string, title: string, city: string | null, company: { name: string, slug: string, logo_url: string | null }, is_open: boolean }
  history?: Array<{ from: string | null, to: string, at: string | null }>
  interview: Interview | null
}

export interface Paginated<T> {
  data: T[]
  links: { first: string | null, last: string | null, prev: string | null, next: string | null }
  meta: { current_page: number, last_page: number, per_page: number, total: number }
}
