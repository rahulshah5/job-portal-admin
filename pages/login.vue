<script setup lang="ts">
import { z } from 'zod'
import { NotAdminError } from '~/stores/auth'

definePageMeta({ layout: 'auth', middleware: 'guest' })
useSeoMeta({ title: 'Log in' })

const auth = useAuthStore()
const route = useRoute()
const state = reactive({ email: '', password: '' })
const schema = z.object({ email: z.email('Enter a valid email'), password: z.string().min(1, 'Enter your password') })
const challenge = ref<string | null>(null)
const twoFactor = reactive({ code: '', recovery_code: '', useRecovery: false })
/** Wrong email/password (422 on `email`): shown under the password field, both fields in error. */
const credentialsError = ref('')
/** Anything else (suspended, throttled, offline): shown inline above the button. */
const error = ref('')
const loading = ref(false)

async function afterLogin() {
  await navigateTo(safeRedirect(route.query.redirect) || '/')
}

/** A non-admin account is signed out again by the store; say so instead of a generic failure. */
function failureMessage(e: unknown, err: ReturnType<typeof toApiError>) {
  return e instanceof NotAdminError ? e.message : authErrorMessage(err)
}

async function submit() {
  error.value = ''
  credentialsError.value = ''
  loading.value = true
  try {
    const result = await auth.login(state)
    if (result.twoFactor) { challenge.value = result.challenge; return }
    await afterLogin()
  } catch (e) {
    const err = toApiError(e)
    const field = err.errors.email?.[0] ?? err.errors.password?.[0]
    if (field) credentialsError.value = field
    else error.value = failureMessage(e, err)
  } finally { loading.value = false }
}

async function submitTwoFactor() {
  error.value = ''
  loading.value = true
  try {
    await auth.completeTwoFactor(challenge.value!, twoFactor.useRecovery ? { recovery_code: twoFactor.recovery_code } : { code: twoFactor.code })
    await afterLogin()
  } catch (e) {
    const err = toApiError(e)
    error.value = err.errors.challenge?.[0] ?? err.errors.code?.[0] ?? err.errors.recovery_code?.[0] ?? failureMessage(e, err)
    if (err.errors.challenge || e instanceof NotAdminError) challenge.value = null
  } finally { loading.value = false }
}
</script>

<template>
  <AuthCard v-if="!challenge" title="Admin console" subtitle="Log in with your administrator account.">
    <UForm :state="state" :schema="schema" class="grid gap-4" @submit="submit">
      <UFormField label="Email" name="email" :error="credentialsError ? true : undefined">
        <UInput v-model="state.email" type="email" autocomplete="email" placeholder="you@email.com" class="w-full" />
      </UFormField>
      <UFormField label="Password" name="password" :error="credentialsError || undefined">
        <template #hint>
          <NuxtLink :to="siteLink('/forgot-password')" external class="text-[13.5px] font-medium text-highlighted hover:underline">Forgot?</NuxtLink>
        </template>
        <UInput v-model="state.password" type="password" autocomplete="current-password" class="w-full" />
      </UFormField>
      <p v-if="error" role="alert" class="text-[13px] font-medium text-error">{{ error }}</p>
      <UButton type="submit" block size="lg" :loading="loading" label="Log in" />
    </UForm>
  </AuthCard>

  <AuthCard
    v-else
    title="Two-factor authentication"
    :subtitle="twoFactor.useRecovery ? 'Enter one of your saved recovery codes.' : 'Enter the 6-digit code from your authenticator app.'"
  >
    <form class="grid gap-4" @submit.prevent="submitTwoFactor">
      <UFormField :label="twoFactor.useRecovery ? 'Recovery code' : 'Authenticator code'" :error="error || undefined">
        <UInput
          v-if="!twoFactor.useRecovery"
          v-model="twoFactor.code"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="6"
          size="lg"
          class="w-full"
          :ui="{ base: 'text-center text-[22px] font-medium tracking-[0.4em]' }"
        />
        <UInput v-else v-model="twoFactor.recovery_code" class="w-full" />
      </UFormField>
      <UButton type="submit" block size="lg" :loading="loading" label="Verify and log in" />
      <p class="text-center text-sm">
        <UButton
          variant="link"
          color="neutral"
          class="p-0 text-sm font-medium text-highlighted"
          :label="twoFactor.useRecovery ? 'Use an authenticator code' : 'Use a recovery code'"
          @click="twoFactor.useRecovery = !twoFactor.useRecovery; error = ''"
        />
        <span class="text-muted"> · </span>
        <UButton variant="link" color="neutral" class="p-0 text-sm font-medium text-highlighted" label="Back to log in" @click="challenge = null; error = ''" />
      </p>
    </form>
  </AuthCard>
</template>
