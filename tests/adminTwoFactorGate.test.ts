import { describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { setResponseStatus } from 'h3'
import { useAdminTwoFactorGate, useApi } from '~/composables/useApi'

registerEndpoint('/api/v1/admin/needs-2fa', (event) => {
  setResponseStatus(event, 403)
  return { message: 'Enable two-factor authentication to use the admin area.', code: 'two_factor_required' }
})
registerEndpoint('/api/v1/admin/forbidden', (event) => {
  setResponseStatus(event, 403)
  return { message: 'Forbidden.' }
})

describe('admin two-factor gate', () => {
  it('stays closed on an ordinary 403', async () => {
    const gate = useAdminTwoFactorGate()
    gate.value = false
    await useApi().api('/admin/forbidden').catch(() => {})
    expect(gate.value).toBe(false)
  })

  it('opens on 403 two_factor_required', async () => {
    const gate = useAdminTwoFactorGate()
    gate.value = false
    await useApi().api('/admin/needs-2fa').catch(() => {})
    expect(gate.value).toBe(true)
    gate.value = false
  })
})
