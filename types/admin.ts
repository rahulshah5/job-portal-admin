/** Shapes returned by the admin API (backend app/Http/Controllers/Api/V1/Admin). */

export interface Column { key: string; label: string; sortable?: boolean; class?: string }

export interface FilterField {
  key: string
  label: string
  type: 'search' | 'select' | 'date' | 'number'
  options?: Array<{ label: string; value: string }>
  placeholder?: string
}

export interface AdminUser {
  id: number
  name: string
  email: string
  phone: string | null
  role: 'candidate' | 'employer' | 'admin'
  status: 'active' | 'pending_approval' | 'suspended' | 'deactivated'
  email_verified: boolean
  two_factor_enabled: boolean
  last_login_at: string | null
  created_at: string | null
  company: { id: number; name: string; slug: string; approval_status: string; is_verified: boolean } | null
  applications_count?: number
  tokens_count?: number
}

export interface CompanyDocument { id: number; type: string; original_name: string; status: string; note: string | null }

export interface AdminCompany {
  id: number
  name: string
  slug: string
  email: string | null
  phone: string | null
  city: string | null
  registration_number: string | null
  approval_status: 'pending' | 'approved' | 'rejected' | 'suspended'
  rejection_reason: string | null
  approved_at: string | null
  is_verified: boolean
  verified_at: string | null
  phone_verified_at: string | null
  created_at: string | null
  owner?: { id: number; name: string; email: string; status: string } | null
  jobs_count?: number
  documents?: CompanyDocument[]
  applications_count?: number
  recent_activity?: Array<{ id: number; action: string; admin: { id: number; name: string } | null; reason: string | null; created_at: string | null }>
  /** Invited recruiters (the owner is listed separately). */
  team?: Array<{ id: number; name: string; email: string; status: string }>
  pending_invitations?: number
  /** Prepaid balance (minor units) for unlocking suggested candidates. */
  wallet?: { balance: number; unlocks_count: number; recent: Array<{ id: number; type: string; amount: number; balance_after: number; by: string | null; note: string | null; created_at: string | null }> }
}

export interface AdminJob {
  id: number
  title: string
  slug: string
  status: string
  is_flagged: boolean
  moderation_note: string | null
  city: string | null
  country: string | null
  type: string | null
  work_mode: string | null
  salary_min: number | null
  salary_max: number | null
  salary_currency: string | null
  salary_hidden: boolean
  description: string | null
  responsibilities: string | null
  requirements: string | null
  benefits: string | null
  applications_count: number | null
  published_at: string | null
  expires_at: string | null
  created_at: string | null
  deleted_at: string | null
  open_reports_count?: number
  company: { id: number; name: string; approval_status: string } | null
  poster: { id: number; name: string } | null
  moderation_history?: Array<{ id: number; action: string; note: string | null; admin: { id: number | null; name: string | null }; created_at: string | null }>
  open_reports?: Array<{ id: number; reason: string; details: string | null; reporter: { id: number; name: string } | null; created_at: string | null }>
}

export interface JobReportRow {
  id: number
  reason: string
  details: string | null
  status: 'open' | 'resolved' | 'dismissed'
  resolution_note: string | null
  reviewed_at: string | null
  created_at: string | null
  reporter: { id: number; name: string } | null
  job: { id: number; title: string; slug: string; status: string; company: { id: number; name: string } | null } | null
}

type ReportPerson = { id: number; name: string; role: 'candidate' | 'employer' | 'admin'; status: string } | null

export interface MessageReportRow {
  id: number
  reason: string
  status: 'open' | 'resolved' | 'dismissed'
  resolution_note: string | null
  reviewed_at: string | null
  created_at: string | null
  reporter: ReportPerson
  message: { id: number; body: string; sent_at: string | null; attachments: string[]; sender: ReportPerson } | null
}

export interface AdminPayment {
  id: number
  reference: string
  purpose: 'subscription' | 'promotion' | 'wallet_topup'
  gateway: string
  gateway_txn_id: string | null
  amount: number
  currency: string
  status: string
  receipt_no: string | null
  company: { id: number; name: string } | null
  user: { id: number; name: string; email: string } | null
  paid_at: string | null
  created_at: string | null
  payload?: Record<string, unknown> | null
  subscription?: { id: number; plan: string | null; status: string } | null
}

export interface PlanLimits { active_jobs: number; featured_jobs: number; recruiters: number; candidate_database: boolean; analytics: boolean; applicant_tools: boolean }

export interface Plan {
  id: number
  name: string
  slug: string
  price_amount: number
  currency: string
  interval: 'monthly' | 'yearly'
  limits: PlanLimits
  is_active: boolean
  sort_order: number
  is_current?: boolean
}

export interface PromotionPackage { id: number; type: string; name: string; price_amount: number; currency: string; duration_days: number; is_active: boolean }

export interface AuditEntry {
  id: number
  action: string
  admin: { id: number; name: string } | null
  subject_type: string | null
  subject_id: number | null
  properties: Record<string, unknown> | null
  created_at: string | null
}

export interface AdminDashboard {
  users: { total: number; candidates: number; employers: number; admins: number }
  employers: { verified: number; pending_approval: number }
  jobs: { total: number; active: number; expired: number; pending_review: number }
  applications: { total: number; selected: number }
  revenue: { total: Array<{ currency: string; amount: number }>; this_month: Array<{ currency: string; amount: number }> }
  subscriptions: { active: number }
  pending_approvals: number
  open_reports: number
  open_message_reports: number
}

export const PROMOTION_TYPE_LABELS: Record<string, string> = {
  featured: 'Featured job',
  homepage: 'Homepage spotlight',
  top_search: 'Top of search',
  category: 'Category spotlight',
  highlight: 'Highlighted listing',
  urgent: 'Urgently hiring badge',
}

export interface AdminPost {
  id: number
  title: string
  slug: string
  excerpt: string | null
  body?: string
  status: 'draft' | 'scheduled' | 'published'
  published_at: string | null
  featured_image_url: string | null
  seo_title: string | null
  seo_description: string | null
  category: { id: number; name: string; slug: string } | null
  tags: string[]
  author: { id: number; name: string }
  updated_at: string | null
}

export const PAYMENT_PURPOSE_LABELS: Record<string, string> = { subscription: 'Subscription', promotion: 'Promotion', wallet_topup: 'Balance top-up' }
