<script setup lang="ts">
import type { Plan } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Plans' })

const { api } = useApi()
const toast = useToast()
const { data: plans, error, status, refresh } = await useAsyncData('admin-plans', () => api<{ data: Plan[] }>('/admin/plans').then(r => r.data))

const COLUMNS = [
  { key: 'name', label: 'Plan' },
  { key: 'price_amount', label: 'Price' },
  { key: 'limits', label: 'Limits' },
  { key: 'is_active', label: 'Status' },
  { key: 'actions', label: 'Actions' },
]

const open = ref(false)
const editing = ref<Plan | null>(null)
const form = reactive({ name: '', slug: '', price: '0', interval: 'monthly' as 'monthly' | 'yearly', is_active: true, sort_order: 0, active_jobs: 3, featured_jobs: 0, recruiters: 1, candidate_database: false, analytics: false, applicant_tools: true })
const errors = ref<Record<string, string[]>>({})
const formError = ref('')
const saving = ref(false)

function startCreate() {
  editing.value = null
  Object.assign(form, { name: '', slug: '', price: '0', interval: 'monthly', is_active: true, sort_order: (plans.value?.length ?? 0) + 1, active_jobs: 3, featured_jobs: 0, recruiters: 1, candidate_database: false, analytics: false, applicant_tools: true })
  errors.value = {}
  formError.value = ''
  open.value = true
}

function startEdit(p: Plan) {
  editing.value = p
  Object.assign(form, { name: p.name, slug: p.slug, price: String(fromMinor(p.price_amount)), interval: p.interval, is_active: p.is_active, sort_order: p.sort_order, ...p.limits })
  errors.value = {}
  formError.value = ''
  open.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  formError.value = ''
  const body = {
    name: form.name,
    ...(editing.value ? {} : { slug: form.slug || null }),
    price_amount: toMinor(form.price),
    interval: form.interval,
    is_active: form.is_active,
    sort_order: Number(form.sort_order),
    limits: { active_jobs: Number(form.active_jobs), featured_jobs: Number(form.featured_jobs), recruiters: Number(form.recruiters), candidate_database: form.candidate_database, analytics: form.analytics, applicant_tools: form.applicant_tools },
  }
  try {
    if (editing.value) await api(`/admin/plans/${editing.value.id}`, { method: 'PUT', body })
    else await api('/admin/plans', { method: 'POST', body })
    toast.add({ title: editing.value ? 'Plan updated' : 'Plan created', color: 'success' })
    open.value = false
    await refresh()
  } catch (e) {
    const err = toApiError(e)
    errors.value = err.errors
    formError.value = Object.keys(err.errors).length ? '' : err.message
  } finally {
    saving.value = false
  }
}
const err = (k: string) => errors.value[k]?.[0]
const jobsLimit = (n: number) => (n === -1 ? 'Unlimited' : String(n))
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-h1">Plans</h1>
        <p class="mt-1 text-[15px] text-muted">Subscription plans employers can buy and their limits.</p>
      </div>
      <UButton icon="i-lucide-plus" label="Add plan" @click="startCreate" />
    </div>
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" class="mb-4" />

    <AdminDataTable caption="Plans" :columns="COLUMNS" :rows="plans ?? []" :loading="status === 'pending'">
      <template #cell-name="{ row }">
        <p class="font-medium text-highlighted">{{ row.name }}</p>
        <code class="font-mono text-[13px] text-muted">{{ row.slug }}</code>
      </template>
      <template #cell-price_amount="{ row }">{{ formatMoney(row.price_amount, row.currency) }} / {{ row.interval === 'yearly' ? 'year' : 'month' }}</template>
      <template #cell-limits="{ row }">
        <span class="text-[13px]">{{ jobsLimit(row.limits.active_jobs) }} jobs · {{ row.limits.featured_jobs }} featured · {{ row.limits.recruiters }} recruiters<template v-if="row.limits.candidate_database"> · database</template><template v-if="row.limits.analytics"> · analytics</template><template v-if="row.limits.applicant_tools"> · applicant tools</template></span>
      </template>
      <template #cell-is_active="{ row }"><UBadge :color="row.is_active ? 'success' : 'neutral'" variant="subtle" :label="row.is_active ? 'Active' : 'Hidden'" /></template>
      <template #cell-actions="{ row }"><UButton size="sm" color="neutral" variant="outline" label="Edit" :aria-label="`Edit ${row.name}`" @click="startEdit(row)" /></template>
    </AdminDataTable>

    <UModal v-model:open="open" :title="editing ? `Edit ${editing.name}` : 'Add plan'" description="Prices are entered in rupees; limits apply as soon as you save." :ui="{ content: 'sm:max-w-2xl' }">
      <template #body>
        <form id="plan-form" class="grid gap-4 sm:grid-cols-2" @submit.prevent="save">
          <UAlert v-if="formError" color="error" variant="subtle" :description="formError" class="sm:col-span-2" />
          <UFormField label="Name" :error="err('name')"><UInput v-model="form.name" required maxlength="100" class="w-full" /></UFormField>
          <UFormField v-if="!editing" label="Slug" hint="Optional" :error="err('slug')"><UInput v-model="form.slug" maxlength="100" class="w-full" /></UFormField>
          <UFormField label="Price (NPR)" :error="err('price_amount')"><UInput v-model="form.price" type="number" min="0" step="0.01" class="w-full" /></UFormField>
          <UFormField label="Billing interval" :error="err('interval')">
            <USelect v-model="form.interval" :items="[{ label: 'Monthly', value: 'monthly' }, { label: 'Yearly', value: 'yearly' }]" class="w-full" />
          </UFormField>
          <UFormField label="Display order" :error="err('sort_order')"><UInput v-model.number="form.sort_order" type="number" min="0" class="w-full" /></UFormField>

          <fieldset class="grid gap-4 rounded-lg border border-default p-4 sm:col-span-2 sm:grid-cols-3">
            <legend class="px-1 text-label">Limits</legend>
            <UFormField label="Active jobs" hint="-1 = unlimited" :error="err('limits.active_jobs')"><UInput v-model.number="form.active_jobs" type="number" min="-1" class="w-full" /></UFormField>
            <UFormField label="Featured jobs" :error="err('limits.featured_jobs')"><UInput v-model.number="form.featured_jobs" type="number" min="0" class="w-full" /></UFormField>
            <UFormField label="Recruiters" :error="err('limits.recruiters')"><UInput v-model.number="form.recruiters" type="number" min="1" class="w-full" /></UFormField>
            <UCheckbox v-model="form.candidate_database" label="Candidate database" />
            <UCheckbox v-model="form.analytics" label="Analytics" />
            <UCheckbox v-model="form.applicant_tools" label="Applicant tools" description="Notes, tags, ratings and bulk moves" />
          </fieldset>
          <USwitch v-model="form.is_active" label="Offered to employers" :description="err('is_active')" class="sm:col-span-2" />
        </form>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Cancel" @click="open = false" />
          <UButton type="submit" form="plan-form" :label="editing ? 'Save plan' : 'Create plan'" :loading="saving" />
        </div>
      </template>
    </UModal>
  </div>
</template>
