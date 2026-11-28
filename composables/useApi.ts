import type { ApiError } from '~/types/api'

export function toApiError(e: unknown): ApiError {
  const err = e as { statusCode?: number; status?: number; data?: { message?: string; errors?: Record<string, string[]> }; message?: string }

  return {
    status: err?.statusCode ?? err?.status ?? 0,
    message: err?.data?.message ?? 'Something went wrong. Please try again.',
    errors: err?.data?.errors ?? {},
  }
}

export function useApi() {
  const config = useRuntimeConfig()
  const { token } = useAuthToken()
  // Set when an admin endpoint answers 403 `two_factor_required`; the admin layout then shows a full-page prompt.
  const twoFactorRequired = useAdminTwoFactorGate()

  const api = $fetch.create({
    baseURL: config.public.apiBase,
    headers: { Accept: 'application/json' },
    onRequest({ options }) {
      if (token.value) {
        // Mutate the Headers ofetch provides (lowercase name: the in-process test transport is case-sensitive).
        const bearer = `Bearer ${token.value}`
        if (options.headers instanceof Headers) options.headers.set('authorization', bearer)
        else options.headers = { ...(options.headers as unknown as Record<string, string> | undefined), authorization: bearer } as unknown as Headers
      }
    },
    onResponseError({ response }) {
      if (response.status === 401 && token.value) {
        token.value = null
      }
      if (response.status === 403 && (response._data as { code?: string } | undefined)?.code === 'two_factor_required') {
        twoFactorRequired.value = true
      }
    },
  })

  return { api, token }
}

export const useAdminTwoFactorGate = () => useState('admin-two-factor-required', () => false)
