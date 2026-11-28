/** Collapses a payment status into the three outcomes the UI shows. */
export const interpretPayment = (p: { status: string }): 'success' | 'pending' | 'failed' =>
  p.status === 'paid' ? 'success' : p.status === 'pending' ? 'pending' : 'failed'

/** Amounts travel in minor units (paisa); this renders "NPR 5,000.00". */
export const formatMoney = (minor: number, currency: string) =>
  `${currency} ${(minor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Major units typed by an admin ("2,500.50") -> integer minor units, rounded to the nearest paisa. */
export const toMinor = (major: number | string) => Math.round(Number(String(major).replace(/,/g, '')) * 100)

export const fromMinor = (minor: number) => minor / 100

export const PAYMENT_STATUS_COLOR: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = {
  paid: 'success',
  pending: 'warning',
  failed: 'error',
  refunded: 'neutral',
}
