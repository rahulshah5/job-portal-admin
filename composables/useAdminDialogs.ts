export interface ConfirmSpec {
  title: string
  description?: string
  danger?: boolean
  success?: string
  run: () => Promise<unknown>
  after?: (result: unknown) => unknown
}

export interface ReasonSpec {
  title: string
  description?: string
  label: string
  required?: boolean
  type?: 'textarea' | 'number'
  min?: number
  max?: number
  initial?: string
  maxlength?: number
  danger?: boolean
  success?: string
  run: (value: string) => Promise<unknown>
  after?: (result: unknown) => unknown
}

/**
 * One confirm dialog and one reason dialog per screen, opened imperatively:
 * `ask({ title, run })` / `askReason({ title, label, run })`. Render them with <AdminActionDialogs :state="…" />.
 */
export function useAdminDialogs() {
  const confirm = ref<ConfirmSpec | null>(null)
  const confirmOpen = ref(false)
  const reason = ref<ReasonSpec | null>(null)
  const reasonOpen = ref(false)

  function ask(spec: ConfirmSpec) {
    confirm.value = spec
    confirmOpen.value = true
  }

  function askReason(spec: ReasonSpec) {
    reason.value = spec
    reasonOpen.value = true
  }

  return reactive({ confirm, confirmOpen, reason, reasonOpen, ask, askReason })
}

export type AdminDialogs = ReturnType<typeof useAdminDialogs>
