/** Small display helpers shared by the admin screens. */

/** First field error if the API sent validation errors, otherwise its message ("Only paid payments can be refunded."). */
export function errorMessage(e: unknown): string {
  const err = toApiError(e)
  return Object.values(err.errors)[0]?.[0] ?? err.message
}

/** "2 Oct 2026, 14:05" in the viewer's locale; "—" when empty. */
export function dateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

type Tone = 'success' | 'warning' | 'error' | 'info' | 'neutral'

const TONES: Record<string, Tone> = {
  active: 'success', approved: 'success', published: 'success', paid: 'success', resolved: 'success', confirmed: 'success',
  pending: 'warning', pending_approval: 'warning', pending_review: 'warning', open: 'warning', scheduled: 'info', unconfirmed: 'warning',
  suspended: 'error', rejected: 'error', failed: 'error', deactivated: 'neutral', removed: 'error',
  paused: 'info', draft: 'neutral', expired: 'neutral', closed: 'neutral', cancelled: 'neutral', refunded: 'neutral', dismissed: 'neutral', unsubscribed: 'neutral',
}

export const statusTone = (status: string | null | undefined): Tone => TONES[status ?? ''] ?? 'neutral'

/** Today minus `days`, as YYYY-MM-DD (local date). */
export function isoDaysAgo(days: number, now = new Date()): string {
  const d = new Date(now)
  d.setDate(d.getDate() - days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Triggers a browser download of an object URL (from useAuthedBlob) under the server-provided name. */
export function saveBlob(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Types a browser may render in a tab on our origin; anything else (HTML, SVG, scripts…) could run as our page. */
export const INLINE_VIEWABLE_TYPES = ['application/pdf', 'image/png', 'image/jpeg']

/** Base MIME type of a blob, lowercased and without parameters ("image/png; x=y" -> "image/png"). */
const baseType = (type: string) => type.split(';')[0]!.trim().toLowerCase()

export const isInlineViewable = (type: string) => INLINE_VIEWABLE_TYPES.includes(baseType(type))

/**
 * Decides how to show a user-uploaded file fetched as a blob: view it in a tab only when it is a PDF / PNG / JPEG,
 * otherwise re-wrap it as application/octet-stream so the browser can only save it.
 */
export function viewableBlob(blob: Blob): { blob: Blob; inline: boolean } {
  return isInlineViewable(blob.type) ? { blob, inline: true } : { blob: new Blob([blob], { type: 'application/octet-stream' }), inline: false }
}

/** Opens a safe type in a new tab (falling back to a download if pop-ups are blocked); downloads everything else. */
export function openOrDownloadBlob(blob: Blob, filename: string) {
  const safe = viewableBlob(blob)
  const url = URL.createObjectURL(safe.blob)
  // window.open returns null when 'noopener' is passed, so detach the opener by hand to detect a blocked pop-up.
  const tab = safe.inline ? window.open(url, '_blank') : null
  if (tab) {
    tab.opener = null
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return
  }
  saveBlob(url, filename)
}
