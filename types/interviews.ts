export type InterviewType = 'online' | 'phone' | 'in_person'
export type InterviewStatus = 'scheduled' | 'confirmed' | 'declined' | 'reschedule_requested' | 'completed' | 'cancelled'

/** Backend InterviewResource. Times are ISO-8601 with offset; `timezone` is the zone the interview was booked in. */
export interface Interview {
  id: number
  application_id: number
  type: InterviewType
  starts_at: string
  ends_at: string
  timezone: string
  meeting_link: string | null
  location: string | null
  status: InterviewStatus
  interviewer_name: string
  notes: string | null
  candidate_response_at: string | null
  job?: { id: number; title: string; company: { name: string; slug: string } | null }
  candidate?: { id: number; name: string }
}

export const INTERVIEW_TYPE_LABELS: Record<InterviewType, string> = { online: 'Online', phone: 'Phone', in_person: 'In person' }

export const INTERVIEW_STATUS_LABELS: Record<InterviewStatus, string> = {
  scheduled: 'Scheduled',
  confirmed: 'Confirmed',
  declined: 'Declined',
  reschedule_requested: 'Reschedule requested',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const INTERVIEW_STATUS_COLORS: Record<InterviewStatus, 'primary' | 'success' | 'error' | 'warning' | 'neutral'> = {
  scheduled: 'primary',
  confirmed: 'success',
  declined: 'error',
  reschedule_requested: 'warning',
  completed: 'neutral',
  cancelled: 'neutral',
}

/** Statuses that still occupy a slot and can be edited/answered (backend Interview::ACTIVE). */
export const ACTIVE_INTERVIEW_STATUSES: InterviewStatus[] = ['scheduled', 'confirmed', 'reschedule_requested']
