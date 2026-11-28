<script setup lang="ts">
import QRCode from 'qrcode'
import type { Session } from '~/types/api'

const auth = useAuthStore()
const { api } = useApi()
const toast = useToast()

function fail(e: unknown) {
  const err = toApiError(e)
  toast.add({ title: err.errors[Object.keys(err.errors)[0] ?? '']?.[0] ?? err.message, color: 'error' })
}

// ---- Change password ----
const pw = reactive({ current_password: '', password: '', password_confirmation: '' })
const pwErrors = ref<Record<string, string[]>>({})
const pwLoading = ref(false)

async function changePassword() {
  pwLoading.value = true
  pwErrors.value = {}
  try {
    await api('/auth/password/change', { method: 'POST', body: { ...pw } })
    Object.assign(pw, { current_password: '', password: '', password_confirmation: '' })
    toast.add({ title: 'Password changed', color: 'success' })
  } catch (e) {
    const err = toApiError(e)
    pwErrors.value = err.errors
    if (!Object.keys(err.errors).length) fail(e)
  } finally { pwLoading.value = false }
}

// ---- Two-factor authentication ----
const twoFactor = reactive({ password: '', code: '' })
const setup = ref<{ secret: string; qr: string } | null>(null)
const recoveryCodes = ref<string[] | null>(null)
const tfErrors = ref<Record<string, string[]>>({})
const tfLoading = ref(false)

async function withTwoFactor(fn: () => Promise<void>) {
  tfLoading.value = true
  tfErrors.value = {}
  try {
    await fn()
  } catch (e) {
    const err = toApiError(e)
    tfErrors.value = err.errors
    if (!Object.keys(err.errors).length) fail(e)
  } finally { tfLoading.value = false }
}

const enableTwoFactor = () => withTwoFactor(async () => {
  const res = await api<{ secret: string; otpauth_url: string }>('/auth/two-factor/enable', { method: 'POST', body: { password: twoFactor.password } })
  setup.value = { secret: res.secret, qr: await QRCode.toDataURL(res.otpauth_url, { margin: 1, width: 192 }) }
  twoFactor.password = ''
})

const confirmTwoFactor = () => withTwoFactor(async () => {
  const res = await api<{ recovery_codes: string[] }>('/auth/two-factor/confirm', { method: 'POST', body: { code: twoFactor.code } })
  recoveryCodes.value = res.recovery_codes
  setup.value = null
  twoFactor.code = ''
  await auth.fetchMe()
})

const disableTwoFactor = () => withTwoFactor(async () => {
  await api('/auth/two-factor', { method: 'DELETE', body: { password: twoFactor.password } })
  twoFactor.password = ''
  recoveryCodes.value = null
  await auth.fetchMe()
  toast.add({ title: 'Two-factor authentication disabled', color: 'success' })
})

async function copyCodes() {
  await navigator.clipboard.writeText((recoveryCodes.value ?? []).join('\n'))
  toast.add({ title: 'Recovery codes copied', color: 'success' })
}

// ---- Active sessions ----
const sessions = ref<Session[]>([])
const sessionsLoading = ref(false)
const sessionColumns = [
  { accessorKey: 'name', header: 'Device' },
  { accessorKey: 'last_used_at', header: 'Last used' },
  { id: 'actions', header: '' },
]

async function loadSessions() {
  sessionsLoading.value = true
  try {
    sessions.value = (await api<{ sessions: Session[] }>('/auth/sessions')).sessions
  } catch (e) { fail(e) } finally { sessionsLoading.value = false }
}

async function revoke(id: number) {
  try {
    await api(`/auth/sessions/${id}`, { method: 'DELETE' })
    await loadSessions()
  } catch (e) { fail(e) }
}

async function revokeOthers() {
  try {
    await api('/auth/sessions', { method: 'DELETE' })
    await loadSessions()
    toast.add({ title: 'Signed out of other devices', color: 'success' })
  } catch (e) { fail(e) }
}

const formatDate = (value: string | null) => value ? new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Never'

onMounted(loadSessions)

// ---- Deactivate account ----
const deactivateOpen = ref(false)
const deactivate = reactive({ password: '' })
const deactivateErrors = ref<Record<string, string[]>>({})
const deactivateLoading = ref(false)

async function deactivateAccount() {
  deactivateLoading.value = true
  deactivateErrors.value = {}
  try {
    await api('/auth/account/deactivate', { method: 'POST', body: { password: deactivate.password } })
  } catch (e) {
    const err = toApiError(e)
    // A 401 means the server already revoked our token, which is the outcome we wanted.
    if (err.status !== 401) {
      deactivateErrors.value = err.errors
      if (!Object.keys(err.errors).length) fail(e)
      deactivateLoading.value = false
      return
    }
  }
  try { await auth.logout() } catch { /* token already revoked server-side */ }
  deactivateLoading.value = false
  deactivateOpen.value = false
  await navigateTo('/login')
}
</script>

<template>
  <div class="max-w-3xl space-y-5">
    <div>
      <h1 class="text-h1">Account security</h1>
      <p class="mt-1 text-[15px] text-muted">Your password, two-step login and the devices signed in to your account.</p>
    </div>

    <UCard>
      <template #header><h2 class="text-h2">Change password</h2></template>
      <form class="grid gap-4 sm:max-w-md" @submit.prevent="changePassword">
        <UFormField label="Current password" :error="pwErrors.current_password?.[0]"><UInput v-model="pw.current_password" type="password" autocomplete="current-password" class="w-full" /></UFormField>
        <UFormField label="New password" :error="pwErrors.password?.[0]">
          <UInput v-model="pw.password" type="password" autocomplete="new-password" class="w-full" />
          <template #help><PasswordStrengthHint :password="pw.password" meter /></template>
        </UFormField>
        <UFormField label="Confirm new password"><UInput v-model="pw.password_confirmation" type="password" autocomplete="new-password" class="w-full" /></UFormField>
        <UButton type="submit" :loading="pwLoading" label="Change password" class="justify-self-start" />
      </form>
    </UCard>

    <UCard>
      <template #header>
        <div class="flex items-center justify-between">
          <h2 class="text-h2">Two-factor authentication</h2>
          <UBadge :color="auth.user?.two_factor_enabled ? 'success' : 'neutral'" variant="soft" :label="auth.user?.two_factor_enabled ? 'Enabled' : 'Disabled'" />
        </div>
      </template>

      <div v-if="recoveryCodes" class="space-y-3">
        <UAlert
          color="warning"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          title="Store these somewhere safe"
          description="Each recovery code can be used once if you lose access to your authenticator. They will not be shown again."
        />
        <ul class="grid grid-cols-2 gap-2 font-mono text-sm">
          <li v-for="code in recoveryCodes" :key="code">{{ code }}</li>
        </ul>
        <div class="flex gap-2">
          <UButton variant="outline" icon="i-lucide-copy" label="Copy" @click="copyCodes" />
          <UButton label="Done" @click="recoveryCodes = null" />
        </div>
      </div>

      <form v-else-if="setup" class="grid gap-4 sm:max-w-md" @submit.prevent="confirmTwoFactor">
        <p class="text-sm text-muted">Scan this QR code with your authenticator app, then enter the 6-digit code to finish.</p>
        <img :src="setup.qr" alt="Two-factor QR code" width="192" height="192" class="rounded-lg border border-default">
        <p class="text-sm">Can't scan? Enter this key manually: <code class="font-mono">{{ setup.secret }}</code></p>
        <UFormField label="Authenticator code" :error="tfErrors.code?.[0]"><UInput v-model="twoFactor.code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="w-full" /></UFormField>
        <UButton type="submit" :loading="tfLoading" label="Confirm and enable" class="justify-self-start" />
      </form>

      <form v-else class="grid gap-4 sm:max-w-md" @submit.prevent="auth.user?.two_factor_enabled ? disableTwoFactor() : enableTwoFactor()">
        <p class="text-sm text-muted">
          {{ auth.user?.two_factor_enabled ? 'Your account is protected with an authenticator app.' : 'Add a second step to your login using an authenticator app.' }}
        </p>
        <UFormField label="Confirm your password" :error="tfErrors.password?.[0]"><UInput v-model="twoFactor.password" type="password" autocomplete="current-password" class="w-full" /></UFormField>
        <UButton type="submit" :loading="tfLoading" class="justify-self-start" :color="auth.user?.two_factor_enabled ? 'error' : 'primary'" :variant="auth.user?.two_factor_enabled ? 'outline' : 'solid'" :label="auth.user?.two_factor_enabled ? 'Disable two-factor' : 'Enable two-factor'" />
      </form>
    </UCard>

    <UCard>
      <template #header>
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-h2">Active sessions</h2>
          <UButton size="sm" color="neutral" variant="outline" class="min-h-11" label="Sign out other devices" @click="revokeOthers" />
        </div>
      </template>
      <UTable :data="sessions" :columns="sessionColumns" :loading="sessionsLoading">
        <template #name-cell="{ row }">
          <span>{{ row.original.name }}</span>
          <UBadge v-if="row.original.current" class="ml-2" size="sm" color="success" variant="soft" label="This device" />
        </template>
        <template #last_used_at-cell="{ row }">{{ formatDate(row.original.last_used_at) }}</template>
        <template #actions-cell="{ row }">
          <UButton v-if="!row.original.current" size="sm" color="error" variant="outline" label="Revoke" @click="revoke(row.original.id)" />
        </template>
      </UTable>
    </UCard>

    <!-- The API rejects deactivation for admins (403), so the card is not offered to them. -->
    <UCard v-if="auth.user?.role !== 'admin'" class="ring-brick-100">
      <template #header><h2 class="text-h2 !text-error">Danger zone</h2></template>
      <p class="mb-4 text-sm text-muted">Deactivating your account signs you out everywhere. You can reactivate it by logging in again.</p>
      <UButton color="error" variant="outline" label="Deactivate account" @click="deactivateOpen = true" />
    </UCard>

    <UModal v-if="auth.user?.role !== 'admin'" v-model:open="deactivateOpen" title="Deactivate your account?" description="Enter your password to confirm.">
      <template #body>
        <form id="deactivate-form" class="space-y-4" @submit.prevent="deactivateAccount">
          <UFormField label="Password" :error="deactivateErrors.password?.[0]"><UInput v-model="deactivate.password" type="password" autocomplete="current-password" class="w-full" /></UFormField>
        </form>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Cancel" @click="deactivateOpen = false" />
          <UButton type="submit" form="deactivate-form" color="error" :loading="deactivateLoading" label="Deactivate" />
        </div>
      </template>
    </UModal>
  </div>
</template>
