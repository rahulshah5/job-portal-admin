import { describe, expect, it } from 'vitest'
import { safeRedirect } from '~/utils/safeRedirect'

describe('safeRedirect', () => {
  it('keeps same-site paths', () => {
    expect(safeRedirect('/candidate/security?tab=2')).toBe('/candidate/security?tab=2')
  })

  it.each([
    ['absolute url', 'https://evil.test'],
    ['protocol-relative', '//evil.test'],
    ['backslash trick', '/\\evil.test'],
    ['tab', '/\tevil.test'],
    ['newline', '/a\nb'],
    ['nul', '/a\u0000b'],
    ['not a path', 'candidate'],
    ['array', ['/a']],
    ['undefined', undefined],
    ['null', null],
  ])('rejects %s', (_n, v) => {
    expect(safeRedirect(v)).toBeNull()
  })
})
