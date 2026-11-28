import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { setResponseStatus } from 'h3'
import LogoutButton from '~/components/LogoutButton.vue'
import DashboardShell from '~/components/DashboardShell.vue'

let logoutCalls = 0
let logoutAuth = ''
let logoutStatus = 204

registerEndpoint('/api/v1/auth/logout', { method: 'POST', handler: (event) => {
  logoutCalls++
  logoutAuth = event.node.req.headers.authorization ?? ''
  setResponseStatus(event, logoutStatus)
  return logoutStatus === 204 ? null : { message: 'Server error' }
} })

// Every route is behind the auth middleware: answer /auth/me so `push('/')` below stays on / instead of
// redirecting to /login (which would satisfy the navigation assertions before logout ran).
registerEndpoint('/api/v1/auth/me', () => ({
  user: { id: 1, name: 'Asha', email: 'a@x.test', phone: null, role: 'admin', status: 'active', email_verified: true, two_factor_enabled: false, company: null },
}))

const currentPath = () => useRouter().currentRoute.value.path

beforeEach(async () => {
  logoutCalls = 0
  logoutAuth = ''
  logoutStatus = 204
  useCookie('admin_auth_token').value = 'test-token'
  // Drop the cached store so it is rebuilt against the cookie set above.
  useNuxtApp().$pinia._s.delete('auth')
  await useRouter().push('/')
})

afterEach(() => {
  useCookie('admin_auth_token').value = null
})

describe('LogoutButton', () => {
  it('has the accessible name "Log out"', async () => {
    const wrapper = await mountSuspended(LogoutButton)

    expect(wrapper.get('button').text()).toBe('Log out')
    wrapper.unmount()
  })

  it('revokes the token, clears the session and navigates to /login', async () => {
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Asha', email: 'a@x.test', phone: null, role: 'admin', status: 'active', email_verified: true, two_factor_enabled: false, company: null }
    const wrapper = await mountSuspended(LogoutButton)

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(currentPath()).toBe('/login'))

    expect(logoutCalls).toBe(1)
    expect(logoutAuth).toBe('Bearer test-token')
    expect(useCookie('admin_auth_token').value).toBeFalsy()
    expect(auth.user).toBeNull()
    wrapper.unmount()
  })

  it('still signs out locally and navigates when the server call fails', async () => {
    logoutStatus = 500
    const auth = useAuthStore()
    const wrapper = await mountSuspended(LogoutButton)

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(currentPath()).toBe('/login'))

    expect(logoutCalls).toBe(1)
    expect(useCookie('admin_auth_token').value).toBeFalsy()
    expect(auth.user).toBeNull()
    wrapper.unmount()
  })
})

describe('Log out placement', () => {
  it('is shown in the dashboard shell header alongside the actions slot', async () => {
    const wrapper = await mountSuspended(DashboardShell, {
      props: { title: 'Admin', nav: [{ label: 'Dashboard', to: '/', icon: 'i-lucide-home' }] },
      slots: { actions: () => 'CUSTOM ACTION' },
    })

    expect(wrapper.get('header').text()).toContain('CUSTOM ACTION')
    expect(wrapper.get('header').findAll('button').some(b => b.text() === 'Log out')).toBe(true)
    wrapper.unmount()
  })
})
