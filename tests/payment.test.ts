import { describe, expect, it } from 'vitest'
import { formatMoney, fromMinor, interpretPayment, toMinor } from '~/utils/payment'

describe('payment utils', () => {
  it.each([['paid', 'success'], ['pending', 'pending'], ['failed', 'failed'], ['refunded', 'failed']])('%s -> %s', (status, expected) => {
    expect(interpretPayment({ status })).toBe(expected)
  })
  it('formats minor units', () => {
    expect(formatMoney(500000, 'NPR')).toBe('NPR 5,000.00')
    expect(formatMoney(150, 'NPR')).toBe('NPR 1.50')
  })
  it('converts between major and minor units without float drift', () => {
    expect(toMinor(19.99)).toBe(1999)
    expect(toMinor('2,500.5')).toBe(250050)
    expect(fromMinor(250050)).toBe(2500.5)
  })
})
