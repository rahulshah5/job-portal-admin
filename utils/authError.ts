import type { ApiError } from '~/types/api'

/** Generic (non-field) message for an auth form: throttling and connection problems get plain wording. */
export function authErrorMessage(err: Pick<ApiError, 'status' | 'message'>): string {
  if (err.status === 429) return 'Too many attempts. Wait a minute, then try again.'
  if (err.status === 0) return 'We couldn\'t reach the server. Check your connection and try again.'
  return err.message
}
