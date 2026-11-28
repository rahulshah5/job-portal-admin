import { defineStore } from 'pinia'
import type { User } from '~/types/api'

type LoginResult = { twoFactor: false } | { twoFactor: true; challenge: string }
type LoginResponse = { token: string; user: User } | { two_factor_required: true; challenge: string }

/** Thrown when a non-admin account signs in: the session is revoked and the user stays on the login page. */
export class NotAdminError extends Error {
  constructor() {
    super('This console is for administrators. Use the main site to sign in to your account.')
  }
}

export const useAuthStore = defineStore('auth', () => {
  const { api, token } = useApi()
  const user = ref<User | null>(null)

  const isAuthenticated = computed(() => !!token.value)
  const twoFactorGate = useAdminTwoFactorGate()

  function clear() {
    token.value = null
    user.value = null
    twoFactorGate.value = false
  }

  async function start(res: { token: string; user: User }) {
    twoFactorGate.value = false
    token.value = res.token
    if (res.user.role !== 'admin') {
      // Revoke the token we were just issued rather than leaving a stray session on the account.
      try { await api('/auth/logout', { method: 'POST' }) } catch { /* best effort */ }
      clear()
      throw new NotAdminError()
    }
    user.value = res.user
  }

  async function fetchMe() {
    try {
      user.value = (await api<{ user: User }>('/auth/me')).user
    } catch (e) {
      // Only an authentication failure ends the session; network errors and 5xx leave it untouched.
      if (toApiError(e).status === 401) clear()
    }
  }

  async function login(payload: { email: string; password: string }): Promise<LoginResult> {
    const res = await api.raw<LoginResponse>('/auth/login', { method: 'POST', body: { ...payload, device_name: 'admin' } })
    if (res.status === 202 && res._data && 'challenge' in res._data) return { twoFactor: true, challenge: res._data.challenge }
    await start(res._data as { token: string; user: User })
    return { twoFactor: false }
  }

  async function completeTwoFactor(challenge: string, input: { code?: string; recovery_code?: string }) {
    await start(await api('/auth/two-factor/challenge', { method: 'POST', body: { challenge, device_name: 'admin', ...input } }))
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // The local session is dropped regardless; a failed revoke must not keep the user signed in.
    } finally {
      clear()
    }
  }

  return { user, isAuthenticated, fetchMe, login, completeTwoFactor, logout }
})
