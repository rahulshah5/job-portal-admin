import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import SecuritySettings from '~/components/SecuritySettings.vue'
import type { UserRole } from '~/types/api'

registerEndpoint('/api/v1/auth/sessions', { method: 'GET', handler: () => ({ sessions: [] }) })

function signIn(role: UserRole) {
  useCookie('admin_auth_token').value = 'test-token'
  useNuxtApp().$pinia._s.delete('auth')
  const auth = useAuthStore()
  auth.user = { id: 1, name: 'Test', email: 't@x.test', phone: null, role, status: 'active', email_verified: true, two_factor_enabled: false, company: null }
}

beforeEach(() => {
  useCookie('admin_auth_token').value = null
})

describe('SecuritySettings', () => {
  it.each<UserRole>(['candidate', 'employer'])('offers account deactivation to a %s', async (role) => {
    signIn(role)
    const wrapper = await mountSuspended(SecuritySettings)

    expect(wrapper.text()).toContain('Deactivate account')
    wrapper.unmount()
  })

  it('hides account deactivation for an admin but keeps the other security cards', async () => {
    signIn('admin')
    const wrapper = await mountSuspended(SecuritySettings)

    expect(wrapper.text()).not.toContain('Deactivate account')
    expect(wrapper.text()).not.toContain('Danger zone')
    expect(wrapper.text()).toContain('Change password')
    expect(wrapper.text()).toContain('Two-factor authentication')
    expect(wrapper.text()).toContain('Active sessions')
    wrapper.unmount()
  })
})
