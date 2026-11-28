/** Display helpers shared by the job card, job detail page and saved-jobs list (design system v4). */

type Salary = { min: number | null, max: number | null, currency: string } | null | undefined

/** "full_time" → "Full time". */
export function humanize(v: string | null | undefined): string {
  if (!v) return ''
  const t = v.replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** "NPR 20,000 – 50,000", "NPR 20,000", or "Negotiable" when the employer gave no figures. */
export function salaryText(salary: Salary): string {
  if (!salary || (salary.min === null && salary.max === null)) return 'Negotiable'
  const fmt = (n: number) => n.toLocaleString('en-US')
  if (salary.min && salary.max) return `${salary.currency} ${fmt(salary.min)} – ${fmt(salary.max)}`
  return `${salary.currency} ${fmt(salary.min ?? salary.max ?? 0)}`
}

export function hasSalary(salary: Salary): boolean {
  return !!salary && (salary.min !== null || salary.max !== null)
}

/** "Kathmandu, Nepal" (whichever parts exist). */
export function jobLocation(job: { city: string | null, country: string | null }): string {
  return [job.city, job.country].filter(Boolean).join(', ')
}

const DAY = 24 * 60 * 60 * 1000

/** Whole days from `now` (local midnight) until a YYYY-MM-DD deadline (inclusive of that day). */
export function daysUntil(deadline: string | null | undefined, now: Date = new Date()): number | null {
  if (!deadline) return null
  const [y, m, d] = deadline.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return null
  const end = Date.UTC(y, m - 1, d)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((end - today) / DAY)
}

/** "Closes today" / "Closes tomorrow" / "Closes in N days" for deadlines within a week, else null. */
export function closingSoonLabel(deadline: string | null | undefined, now: Date = new Date()): string | null {
  const days = daysUntil(deadline, now)
  if (days === null || days < 0 || days > 7) return null
  if (days === 0) return 'Closes today'
  if (days === 1) return 'Closes tomorrow'
  return `Closes in ${days} days`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "30 Sep 2026". Read in UTC so server and client render the same text. */
export function shortDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value.length === 10 ? `${value}T00:00:00Z` : value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/** "5+ years", "No minimum" — from the job's minimum years, falling back to its level. */
export function experienceText(years: number | null | undefined, level: string | null | undefined): string {
  if (years && years > 0) return `${years}+ ${years === 1 ? 'year' : 'years'}`
  if (level) return humanize(level)
  return 'No minimum'
}

const EDUCATION_LABELS: Record<string, string> = {
  none: 'Not required',
  high_school: 'High school',
  diploma: 'Diploma',
  bachelor: "Bachelor's degree",
  master: "Master's degree",
  doctorate: 'Doctorate',
}

export function educationText(level: string | null | undefined): string {
  if (!level) return 'Not required'
  return EDUCATION_LABELS[level] ?? humanize(level)
}

const decode = (s: string) => s
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")

const stripTags = (s: string) => decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

/**
 * Splits a benefits field (rich-text list or plain lines) into short items for the check tiles.
 * Returns null when the text is prose rather than a list, so the caller renders it as-is.
 */
export function benefitItems(text: string | null | undefined): string[] | null {
  if (!text || !text.trim()) return null
  const li = [...text.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(m => stripTags(m[1] ?? '')).filter(Boolean)
  const items = li.length
    ? li
    : text.split(/<br\s*\/?>|<\/p>|\n/i).map(stripTags).map(s => s.replace(/^[-•*]\s*/, '')).filter(Boolean)
  if (!items.length || items.some(i => i.length > 90)) return null
  return items
}

/**
 * Earliest deadline the API accepts for a published job: it must be strictly after "today", and the API
 * (APP_TIMEZONE=UTC) decides what today is. So: tomorrow in UTC, whatever the browser's time zone.
 */
export function earliestDeadline(now: Date = new Date()): string {
  return new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10)
}

/** Promotion disclosures for a job, in reading order: "Featured" / "Sponsored", then "Urgently hiring". */
export function promotionLabels(job: { label?: string | null, is_featured?: boolean, is_urgent?: boolean }): string[] {
  const out: string[] = []
  const label = job.label ?? (job.is_featured ? 'Featured' : null)
  if (label) out.push(label)
  if (job.is_urgent) out.push('Urgently hiring')
  return out
}
