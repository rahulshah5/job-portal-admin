import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { readBody, setResponseStatus } from 'h3'
import { NotAdminError } from '~/stores/auth'

const admin = { id: 1, name: 'Asha', email: 'a@x.test', phone: null, role: 'admin', status: 'active', email_verified: true, two_factor_enabled: false, company: null }

// Per-test switches for the mocked backend.
let logoutStatus = 204
let logoutCalls = 0
let meStatus = 200
let challengeBody: Record<string, unknown> = {}
let loginBody: Record<string, unknown> = {}

registerEndpoint('/api/v1/auth/login', { method: 'POST', handler: async (event) => {
  loginBody = await readBody(event)
  if (loginBody.email === '2fa@x.test') { setResponseStatus(event, 202); return { two_factor_required: true, challenge: 'chal' } }
  if (loginBody.email === 'employer@x.test') return { token: 'tok-emp', user: { ...admin, role: 'employer' } }
  return { token: 'tok', user: admin }
} })
registerEndpoint('/api/v1/auth/two-factor/challenge', { method: 'POST', handler: async (event) => {
  challengeBody = await readBody(event)
  if (challengeBody.code === '000000') return { token: 'tok-cand', user: { ...admin, role: 'candidate' } }
  return { token: 'tok-2fa', user: { ...admin, two_factor_enabled: true } }
} })
registerEndpoint('/api/v1/auth/logout', { method: 'POST', handler: (event) => {
  logoutCalls++
  setResponseStatus(event, logoutStatus)
  return logoutStatus === 204 ? null : { message: 'Server error' }
} })
registerEndpoint('/api/v1/auth/me', (event) => {
  if (meStatus !== 200) { setResponseStatus(event, meStatus); return { message: 'nope' } }
  return { user: admin }
})

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useCookie('admin_auth_token').value = null
    logoutStatus = 204
    logoutCalls = 0
    meStatus = 200
    challengeBody = {}
    loginBody = {}
  })

  it('stores token and user on login', async () => {
    const auth = useAuthStore()
    const result = await auth.login({ email: 'a@x.test', password: 'pw' })

    expect(result).toEqual({ twoFactor: false })
    expect(loginBody.device_name).toBe('admin')
    expect(useCookie('admin_auth_token').value).toBe('tok')
    expect(auth.user?.name).toBe('Asha')
  })

  it('rejects a non-admin account and revokes the token it was issued', async () => {
    const auth = useAuthStore()

    await expect(auth.login({ email: 'employer@x.test', password: 'pw' })).rejects.toBeInstanceOf(NotAdminError)

    expect(logoutCalls).toBe(1)
    expect(useCookie('admin_auth_token').value).toBeFalsy()
    expect(auth.user).toBeNull()
  })

  it('returns the challenge instead of a session for 2FA accounts', async () => {
    const auth = useAuthStore()
    const result = await auth.login({ email: '2fa@x.test', password: 'pw' })

    expect(result).toEqual({ twoFactor: true, challenge: 'chal' })
    expect(useCookie('admin_auth_token').value).toBeFalsy()
    expect(auth.user).toBeNull()
  })

  it('completeTwoFactor stores the token and user', async () => {
    const auth = useAuthStore()
    await auth.completeTwoFactor('chal', { code: '123456' })

    expect(challengeBody).toMatchObject({ challenge: 'chal', code: '123456', device_name: 'admin' })
    expect(useCookie('admin_auth_token').value).toBe('tok-2fa')
    expect(auth.user?.two_factor_enabled).toBe(true)
  })

  it('completeTwoFactor rejects a non-admin account', async () => {
    const auth = useAuthStore()

    await expect(auth.completeTwoFactor('chal', { code: '000000' })).rejects.toBeInstanceOf(NotAdminError)

    expect(logoutCalls).toBe(1)
    expect(useCookie('admin_auth_token').value).toBeFalsy()
  })

  it('clears state on logout', async () => {
    const auth = useAuthStore()
    await auth.login({ email: 'a@x.test', password: 'pw' })
    useAdminTwoFactorGate().value = true
    await auth.logout()

    expect(auth.user).toBeNull()
    expect(useCookie('admin_auth_token').value).toBeFalsy()
    expect(useAdminTwoFactorGate().value).toBe(false)
  })

  it('clears state on logout even if the server call fails', async () => {
    const auth = useAuthStore()
    await auth.login({ email: 'a@x.test', password: 'pw' })
    logoutStatus = 500

    await expect(auth.logout()).resolves.toBeUndefined()

    expect(auth.user).toBeNull()
    expect(useCookie('admin_auth_token').value).toBeFalsy()
  })

  describe('fetchMe', () => {
    it('loads the user', async () => {
      const auth = useAuthStore()
      useCookie('admin_auth_token').value = 'tok'

      await auth.fetchMe()

      expect(auth.user?.email).toBe('a@x.test')
    })

    it('clears the token and user on 401', async () => {
      const auth = useAuthStore()
      await auth.login({ email: 'a@x.test', password: 'pw' })
      meStatus = 401

      await auth.fetchMe()

      expect(auth.user).toBeNull()
      expect(useCookie('admin_auth_token').value).toBeFalsy()
    })

    it('keeps the session on a server error (5xx)', async () => {
      const auth = useAuthStore()
      await auth.login({ email: 'a@x.test', password: 'pw' })
      meStatus = 503

      await auth.fetchMe()

      expect(auth.user?.name).toBe('Asha')
      expect(useCookie('admin_auth_token').value).toBe('tok')
    })
  })
})
