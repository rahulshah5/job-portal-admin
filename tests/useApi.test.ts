import { describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { setResponseStatus } from 'h3'
import { toApiError, useApi } from '~/composables/useApi'

describe('useApi', () => {
  it('sends the bearer token from the cookie', async () => {
    let seen = ''
    registerEndpoint('/api/v1/echo', event => { seen = event.node.req.headers.authorization ?? ''; return { ok: true } })
    const { api, token } = useApi()
    token.value = 'abc123'

    await api('/echo')

    expect(seen).toBe('Bearer abc123')
    token.value = null
  })

  it('normalises laravel validation errors', async () => {
    // Respond with the raw Laravel body (h3's createError would nest it under data.data).
    registerEndpoint('/api/v1/invalid', event => { setResponseStatus(event, 422); return { message: 'The email field is required.', errors: { email: ['The email field is required.'] } } })
    const { api } = useApi()

    const err = await api('/invalid').catch(toApiError)

    expect(err).toMatchObject({ status: 422, message: 'The email field is required.', errors: { email: ['The email field is required.'] } })
  })

  it('clears the token when the server answers 401', async () => {
    registerEndpoint('/api/v1/unauthorised', event => { setResponseStatus(event, 401); return { message: 'Unauthenticated.' } })
    const { api, token } = useApi()
    token.value = 'stale'

    const err = await api('/unauthorised').catch(toApiError)

    expect(err).toMatchObject({ status: 401, message: 'Unauthenticated.' })
    expect(token.value).toBeFalsy()
  })

  it('keeps the token on other errors', async () => {
    registerEndpoint('/api/v1/broken', event => { setResponseStatus(event, 500); return { message: 'Server error' } })
    const { api, token } = useApi()
    token.value = 'keep'

    await api('/broken').catch(() => {})

    expect(token.value).toBe('keep')
    token.value = null
  })

  it('returns a generic error for unexpected failures', () => {
    expect(toApiError(new Error('boom'))).toMatchObject({ status: 0, errors: {} })
  })
})
