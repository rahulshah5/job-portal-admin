import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { RouteLocationNormalized } from 'vue-router'
import { setResponseStatus } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import authMiddleware from '~/middleware/auth'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateToMock)

let role = 'admin'
let meStatus = 200
let logoutCalls = 0

registerEndpoint('/api/v1/auth/me', (event) => {
  if (meStatus !== 200) { setResponseStatus(event, meStatus); return { message: 'nope' } }
  return { user: { id: 1, name: 'Asha', email: 'a@x.test', phone: null, role, status: 'active', email_verified: true, two_factor_enabled: false, company: null } }
})
registerEndpoint('/api/v1/auth/logout', { method: 'POST', handler: (event) => {
  logoutCalls++
  setResponseStatus(event, 204)
  return null
} })

const to = { fullPath: '/users?page=2', path: '/users' } as RouteLocationNormalized
const run = () => authMiddleware(to, to)

describe('auth middleware', () => {
  beforeEach(() => {
    navigateToMock.mockClear()
    role = 'admin'
    meStatus = 200
    logoutCalls = 0
    useCookie('admin_auth_token').value = 'tok'
    setActivePinia(createPinia())
  })

  it('lets a signed-in admin through', async () => {
    await run()

    expect(navigateToMock).not.toHaveBeenCalled()
    expect(useAuthStore().user?.role).toBe('admin')
  })

  it('sends a visitor without a token to /login with the requested page as redirect', async () => {
    useCookie('admin_auth_token').value = null
    // The cookie ref writes document.cookie on its next flush; the store's own ref reads it at creation.
    await nextTick()
    setActivePinia(createPinia())

    await run()

    expect(navigateToMock).toHaveBeenCalledWith({ path: '/login', query: { redirect: '/users?page=2' } })
  })

  it('sends an expired session (401) to /login', async () => {
    meStatus = 401

    await run()

    expect(navigateToMock).toHaveBeenCalledWith({ path: '/login', query: { redirect: '/users?page=2' } })
    expect(useAuthStore().isAuthenticated).toBe(false)
  })

  it.each(['candidate', 'employer'])('signs out a %s token and sends it to /login', async (r) => {
    role = r

    await run()

    expect(navigateToMock).toHaveBeenCalledWith('/login')
    expect(logoutCalls).toBe(1)
    expect(useAuthStore().user).toBeNull()
    expect(useAuthStore().isAuthenticated).toBe(false)
  })
})
