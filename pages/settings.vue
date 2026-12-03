<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Platform settings' })

interface Settings {
  'site.name': string
  'site.support_email': string | null
  'site.social_links': Record<string, string> | null
  'moderation.auto_approve': boolean
  'jobs.default_lifetime_days': number
  'registration.employers_open': boolean
  'banner.message': string | null
  'unlocks.price': number
}

const NETWORKS = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'twitter', label: 'X (Twitter)' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube', label: 'YouTube' },
]

const { api } = useApi()
const toast = useToast()
const { data, error, refresh } = await useAsyncData('admin-settings', () => api<{ settings: Settings }>('/admin/settings').then(r => r.settings))
const { refresh: refreshPublic } = usePublicSettings()

const form = reactive({ name: '', support_email: '', social: {} as Record<string, string>, auto_approve: false, lifetime: 30, employers_open: true, banner: '', unlock_price: 200 })
watch(data, (s) => {
  if (!s) return
  Object.assign(form, {
    name: s['site.name'],
    support_email: s['site.support_email'] ?? '',
    social: Object.fromEntries(NETWORKS.map(n => [n.key, s['site.social_links']?.[n.key] ?? ''])),
    auto_approve: s['moderation.auto_approve'],
    lifetime: s['jobs.default_lifetime_days'],
    employers_open: s['registration.employers_open'],
    banner: s['banner.message'] ?? '',
    unlock_price: s['unlocks.price'],
  })
}, { immediate: true })

const errors = ref<Record<string, string[]>>({})
const formError = ref('')
const saving = ref(false)
const err = (key: string) => errors.value[`settings.${key}`]?.[0]
// The API reports every social-link error under `settings.site.social_links`; each message names its field
// (e.g. "site_social_links.facebook"), so it is routed back to that input. Anything unmatched shows under the group.
const socialErrors = computed(() => {
  const byNetwork: Record<string, string> = {}
  const general: string[] = []
  for (const msg of errors.value['settings.site.social_links'] ?? []) {
    const network = NETWORKS.find(n => msg.includes(`.${n.key}`))
    if (network && !byNetwork[network.key]) byNetwork[network.key] = msg.replace(/site_social_links\.\w+/, `${network.label} link`)
    else general.push(msg)
  }
  return { byNetwork, general }
})
const socialErr = (network: string) => clientSocial.value[network] ?? socialErrors.value.byNetwork[network]

// Checked before sending so each bad link is flagged on its own field.
const clientSocial = ref<Record<string, string>>({})
function checkSocial(): boolean {
  clientSocial.value = Object.fromEntries(NETWORKS
    .filter(n => form.social[n.key]?.trim() && !/^https:\/\/\S+\.\S+/.test(form.social[n.key]!.trim()))
    .map(n => [n.key, `Enter a full https:// address for ${n.label}.`]))
  return Object.keys(clientSocial.value).length === 0
}

async function save() {
  if (!checkSocial()) {
    formError.value = 'Please fix the highlighted fields.'
    return
  }
  saving.value = true
  errors.value = {}
  formError.value = ''
  const social = Object.fromEntries(Object.entries(form.social).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()]))
  try {
    await api('/admin/settings', {
      method: 'PUT',
      body: {
        settings: {
          'site.name': form.name,
          'site.support_email': form.support_email || null,
          'site.social_links': Object.keys(social).length ? social : null,
          'moderation.auto_approve': form.auto_approve,
          'jobs.default_lifetime_days': Number(form.lifetime),
          'registration.employers_open': form.employers_open,
          'banner.message': form.banner.trim() || null,
          'unlocks.price': Number(form.unlock_price),
        },
      },
    })
    toast.add({ title: 'Settings saved', color: 'success' })
    await Promise.all([refresh(), refreshPublic()])
  } catch (e) {
    const apiErr = toApiError(e)
    errors.value = apiErr.errors
    formError.value = Object.keys(apiErr.errors).length ? 'Please fix the highlighted fields.' : apiErr.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="max-w-3xl">
    <div class="mb-5">
      <h1 class="text-h1">Platform settings</h1>
      <p class="mt-1 text-[15px] text-muted">Site details, moderation and registration. Changes apply immediately and are audit-logged.</p>
    </div>
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" class="mb-4" />

    <form v-if="data" class="space-y-5" @submit.prevent="save">
      <UAlert v-if="formError" color="error" variant="subtle" :description="formError" role="alert" />

      <UCard>
        <template #header><h2 class="text-h2">Site</h2></template>
        <div class="grid gap-4">
          <UFormField label="Site name" :error="err('site.name')" required><UInput v-model="form.name" maxlength="80" class="w-full" /></UFormField>
          <UFormField label="Support email" hint="Shown in the site footer" :error="err('site.support_email')"><UInput v-model="form.support_email" type="email" maxlength="190" class="w-full" /></UFormField>
          <UFormField label="Announcement banner" :hint="`${form.banner.length}/200`" description="Shown at the top of every public, candidate and employer page. Leave empty to hide it." :error="err('banner.message')">
            <UTextarea v-model="form.banner" :rows="2" maxlength="200" class="w-full" />
          </UFormField>
        </div>
      </UCard>

      <UCard>
        <template #header><h2 class="text-h2">Social links</h2></template>
        <div class="grid gap-4 sm:grid-cols-2">
          <p v-for="m in socialErrors.general" :key="m" class="text-[13px] font-medium text-error sm:col-span-2" role="alert">{{ m }}</p>
          <UFormField v-for="n in NETWORKS" :key="n.key" :label="n.label" :error="socialErr(n.key)">
            <UInput v-model="form.social[n.key]" type="url" placeholder="https://" class="w-full" />
          </UFormField>
        </div>
      </UCard>

      <UCard>
        <template #header><h2 class="text-h2">Jobs and registration</h2></template>
        <div class="grid gap-5">
          <USwitch
            v-model="form.auto_approve"
            label="Publish new jobs without review"
            description="When on, jobs from approved employers go live as soon as they are published. When off, every new job waits in Jobs › Pending review until an admin approves it."
          />
          <p v-if="err('moderation.auto_approve')" class="text-[13px] font-medium text-error">{{ err('moderation.auto_approve') }}</p>
          <USwitch
            v-model="form.employers_open"
            label="Accept new employer registrations"
            description="When off, the employer sign-up form is closed; existing employers are not affected."
          />
          <p v-if="err('registration.employers_open')" class="text-[13px] font-medium text-error">{{ err('registration.employers_open') }}</p>
          <UFormField label="Default job lifetime (days)" hint="7–90" description="How long a newly published job stays open when the employer sets no deadline." :error="err('jobs.default_lifetime_days')">
            <UInput v-model.number="form.lifetime" type="number" min="7" max="90" class="w-32" />
          </UFormField>
          <UFormField label="Candidate unlock price (NPR)" hint="1–100,000" description="What an employer pays from their balance to see a suggested candidate's name, contact details and CV. Applies to new unlocks." :error="err('unlocks.price')">
            <UInput v-model.number="form.unlock_price" type="number" min="1" max="100000" class="w-32" />
          </UFormField>
        </div>
      </UCard>

      <UButton type="submit" size="lg" label="Save settings" :loading="saving" />
    </form>
  </div>
</template>
