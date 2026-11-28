<script setup lang="ts">
import { adminNav } from '~/config/navigation'

// An admin endpoint answered 403 `two_factor_required` (PORTAL_ADMIN_REQUIRE_2FA): block the admin area
// with a full-page prompt until two-factor authentication is on. The security page itself stays usable.
const gate = useAdminTwoFactorGate()
const auth = useAuthStore()
const route = useRoute()
watch(() => auth.user?.two_factor_enabled, (on) => { if (on) gate.value = false })
const blocked = computed(() => gate.value && route.path !== '/security')
</script>

<template>
  <DashboardShell title="Admin" :nav="adminNav">
    <section v-if="blocked" class="mx-auto max-w-xl py-12 text-center" aria-labelledby="two-factor-required">
      <UIcon name="i-lucide-shield-alert" class="mx-auto mb-4 size-10 text-highlighted" aria-hidden="true" />
      <h1 id="two-factor-required" class="text-h1">Enable two-factor authentication</h1>
      <p class="mt-3 text-body text-muted">
        The admin area requires two-factor authentication on your account. Turn it on from Account security,
        then come back to this page.
      </p>
      <UButton to="/security" size="lg" class="mt-6" label="Set up two-factor authentication" />
    </section>
    <slot v-else />
  </DashboardShell>
</template>
