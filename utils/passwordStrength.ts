/**
 * Client-side password guidance for the auth and security forms. It is advice only: the server
 * rules (min 8, a lowercase and an uppercase letter, a number) are unchanged and are enforced by
 * each form's schema and by the API. "Weak" means a server rule is still missing.
 */
export type PasswordTone = 'error' | 'warning' | 'success'

export interface PasswordStrength {
  /** 0 = empty, 1 = weak (rules unmet), 2 = fair, 3 = strong, 4 = very strong. */
  score: 0 | 1 | 2 | 3 | 4
  tone: PasswordTone | null
  label: string
}

const RULES: Array<{ test: (pw: string) => boolean, hint: string }> = [
  { test: pw => /[a-z]/.test(pw), hint: 'a lowercase letter' },
  { test: pw => /[A-Z]/.test(pw), hint: 'an uppercase letter' },
  { test: pw => /\d/.test(pw), hint: 'a number' },
]

function joinHints(hints: string[]): string {
  if (hints.length <= 1) return hints.join('')
  return `${hints.slice(0, -1).join(', ')} and ${hints[hints.length - 1]}`
}

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, tone: null, label: '' }

  const length = [...password].length
  const missing = RULES.filter(r => !r.test(password)).map(r => r.hint)

  if (length < 8) {
    const more = missing.length ? ` — add ${joinHints(missing)}` : ''
    return { score: 1, tone: 'error', label: `Too short — ${length} of 8 characters${more}` }
  }
  if (missing.length) return { score: 1, tone: 'error', label: `Weak — add ${joinHints(missing)}` }

  const symbol = /[^A-Za-z0-9]/.test(password)
  const traits = ['mixed case', ...(symbol ? ['a symbol'] : [])].join(', ')
  const summary = `${length} characters, ${traits}`

  if (length >= 14 || (length >= 12 && symbol)) return { score: 4, tone: 'success', label: `Very strong — ${summary}` }
  if (length >= 10 || symbol) return { score: 3, tone: 'success', label: `Strong — ${summary}` }
  return { score: 2, tone: 'warning', label: `Fair — ${summary}. Longer is stronger.` }
}
