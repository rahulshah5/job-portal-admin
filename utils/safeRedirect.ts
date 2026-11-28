/** Returns `value` only if it is a same-site relative path; otherwise null (prevents open redirects). */
export function safeRedirect(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null
  // Reject backslashes and control characters, which browsers may normalise into a different target.
  for (const ch of value) if (ch === '\\' || ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127) return null
  return value
}
