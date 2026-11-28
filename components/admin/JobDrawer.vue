<script setup lang="ts">
import type { AdminJob } from '~/types/admin'

/** Job review drawer: details, duplicate hint, moderation actions, admin edit, history and open reports. */
const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ jobId: number | null }>()
const emit = defineEmits<{ changed: [] }>()

const { api } = useApi()

const { data: job, refresh, error } = useAsyncData(
  'admin-job',
  () => props.jobId ? api<{ job: AdminJob }>(`/admin/jobs/${props.jobId}`).then(r => r.job) : Promise.resolve(null),
  { watch: [() => props.jobId], immediate: false },
)
// The job resource has no featured flag; the active featured list says whether (and until when) it is featured.
const { data: featured, refresh: refreshFeatured, error: featuredError } = useAsyncData(
  'admin-featured-jobs',
  () => api<{ data: Array<{ ends_at: string; job: { id: number } }> }>('/admin/featured-jobs').then(r => r.data),
  { immediate: false },
)
watch(open, (v) => { if (v && props.jobId) { refresh(); refreshFeatured() } })
const featuredUntil = computed(() => featured.value?.find(f => f.job.id === job.value?.id)?.ends_at ?? null)

async function changed() {
  await Promise.all([refresh(), refreshFeatured()])
  emit('changed')
}

const duplicateOf = computed(() => /Possible duplicate of job #(\d+)/.exec(job.value?.moderation_note ?? '')?.[1] ?? null)

// ---- Edit ----
const editOpen = ref(false)
const form = reactive({ title: '', city: '', salary_min: null as number | null, salary_max: null as number | null, salary_currency: 'NPR', salary_hidden: false, description: '', responsibilities: '', requirements: '', benefits: '' })
const editErrors = ref<Record<string, string[]>>({})
const editError = ref('')
const saving = ref(false)
const toast = useToast()

function startEdit() {
  const j = job.value!
  Object.assign(form, {
    title: j.title, city: j.city ?? '', salary_min: j.salary_min, salary_max: j.salary_max, salary_currency: j.salary_currency ?? 'NPR',
    salary_hidden: j.salary_hidden, description: j.description ?? '', responsibilities: j.responsibilities ?? '', requirements: j.requirements ?? '', benefits: j.benefits ?? '',
  })
  editErrors.value = {}
  editError.value = ''
  editOpen.value = true
}

async function saveEdit() {
  saving.value = true
  editErrors.value = {}
  editError.value = ''
  try {
    await api(`/admin/jobs/${job.value!.id}`, {
      method: 'PUT',
      body: { ...form, city: form.city || null, responsibilities: form.responsibilities || null, requirements: form.requirements || null, benefits: form.benefits || null, salary_currency: form.salary_currency.toUpperCase() },
    })
    editOpen.value = false
    toast.add({ title: 'Job updated', color: 'success' })
    await changed()
  } catch (e) {
    const err = toApiError(e)
    editErrors.value = err.errors
    editError.value = Object.keys(err.errors).length ? '' : err.message
  } finally {
    saving.value = false
  }
}
const fieldError = (k: string) => editErrors.value[k]?.[0]
</script>

<template>
  <USlideover v-model:open="open" :title="job?.title ?? 'Job'" :description="job?.company ? `${job.company.name} · posted by ${job.poster?.name ?? 'unknown'}` : undefined" :ui="{ content: 'w-full sm:max-w-2xl' }">
    <template #body>
      <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" />
      <div v-else-if="job" class="space-y-6">
        <div class="flex flex-wrap items-center gap-2">
          <JobStatusBadge :status="job.status" />
          <UBadge v-if="job.is_flagged" color="warning" variant="subtle" icon="i-lucide-flag" label="Flagged" />
          <UBadge v-if="featuredUntil" color="neutral" variant="outline" icon="i-lucide-star" :label="`Featured until ${dateTime(featuredUntil)}`" />
          <UBadge v-if="job.company && job.company.approval_status !== 'approved'" color="warning" variant="subtle" :label="`Company ${humanize(job.company.approval_status).toLowerCase()}`" />
        </div>

        <UAlert
          v-if="duplicateOf"
          color="warning"
          variant="subtle"
          icon="i-lucide-copy"
          title="Possible duplicate"
          :description="job.moderation_note ?? undefined"
          :actions="[{ label: `Open job #${duplicateOf}`, color: 'neutral', variant: 'outline', to: `/jobs?id=${duplicateOf}` }]"
        />
        <UAlert v-else-if="job.moderation_note" color="neutral" variant="subtle" title="Moderation note" :description="job.moderation_note" />

        <UAlert v-if="featuredError" color="warning" variant="subtle" :description="`Could not check whether this job is featured: ${errorMessage(featuredError)}`" />
        <AdminModerationPanel :job="job" :featured-until="featuredUntil" @changed="changed" @edit="startEdit" />

        <section>
          <h3 class="text-h3 mb-2">Details</h3>
          <div class="text-meta mb-3">
            <span v-if="job.city">{{ job.city }}</span>
            <span v-if="job.type">{{ humanize(job.type) }}</span>
            <span v-if="job.work_mode">{{ humanize(job.work_mode) }}</span>
            <span>{{ salaryText(job.salary_hidden || (job.salary_min === null && job.salary_max === null) ? null : { min: job.salary_min, max: job.salary_max, currency: job.salary_currency ?? 'NPR' }) }}</span>
            <span>{{ job.applications_count ?? 0 }} applications</span>
          </div>
          <SafeHtml v-if="job.description" :html="job.description" class="prose max-h-80 overflow-y-auto rounded-lg border border-default p-3" />
        </section>

        <section>
          <h3 class="text-h3 mb-2">Open reports ({{ job.open_reports?.length ?? 0 }})</h3>
          <ul v-if="job.open_reports?.length" class="space-y-2 text-sm">
            <li v-for="r in job.open_reports" :key="r.id" class="rounded-lg border border-default p-3">
              <p class="font-medium">{{ humanize(r.reason) }}</p>
              <p v-if="r.details" class="text-muted">{{ r.details }}</p>
              <p class="mt-1 text-[13px] text-muted">{{ r.reporter?.name ?? 'Anonymous' }} · {{ dateTime(r.created_at) }}</p>
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No open reports.</p>
          <UButton v-if="job.open_reports?.length" class="mt-2" to="/job-reports?status=open" variant="link" color="neutral" label="Resolve in the report queue" />
        </section>

        <section>
          <h3 class="text-h3 mb-2">Moderation history</h3>
          <ol v-if="job.moderation_history?.length" class="space-y-2 text-sm">
            <li v-for="h in job.moderation_history" :key="h.id">
              <span class="font-medium">{{ humanize(h.action) }}</span> by {{ h.admin.name ?? 'system' }} · {{ dateTime(h.created_at) }}
              <p v-if="h.note" class="text-[13px] text-muted">{{ h.note }}</p>
            </li>
          </ol>
          <p v-else class="text-sm text-muted">No moderation actions yet.</p>
        </section>
      </div>
      <p v-else class="text-muted">Loading…</p>

      <UModal v-model:open="editOpen" title="Edit job" description="Changes are saved straight to the live listing and recorded in its history." :ui="{ content: 'sm:max-w-3xl' }">
        <template #body>
          <form id="admin-job-edit" class="grid gap-4 sm:grid-cols-2" @submit.prevent="saveEdit">
            <UAlert v-if="editError" color="error" variant="subtle" :description="editError" class="sm:col-span-2" />
            <UFormField label="Job title" :error="fieldError('title')" class="sm:col-span-2"><UInput v-model="form.title" maxlength="160" class="w-full" /></UFormField>
            <UFormField label="City" :error="fieldError('city')"><UInput v-model="form.city" class="w-full" /></UFormField>
            <UFormField label="Salary currency" :error="fieldError('salary_currency')"><UInput v-model="form.salary_currency" maxlength="3" class="w-full" /></UFormField>
            <UFormField label="Salary from" :error="fieldError('salary_min')"><UInput v-model.number="form.salary_min" type="number" min="0" class="w-full" /></UFormField>
            <UFormField label="Salary to" :error="fieldError('salary_max')"><UInput v-model.number="form.salary_max" type="number" min="0" class="w-full" /></UFormField>
            <UCheckbox v-model="form.salary_hidden" label="Hide salary from candidates" class="sm:col-span-2" />
            <UFormField label="Description" :error="fieldError('description')" class="sm:col-span-2"><RichTextEditor v-model="form.description" label="Description" /></UFormField>
            <UFormField label="Responsibilities" :error="fieldError('responsibilities')" class="sm:col-span-2"><RichTextEditor v-model="form.responsibilities" label="Responsibilities" /></UFormField>
            <UFormField label="Requirements" :error="fieldError('requirements')" class="sm:col-span-2"><RichTextEditor v-model="form.requirements" label="Requirements" /></UFormField>
            <UFormField label="Benefits" :error="fieldError('benefits')" class="sm:col-span-2"><RichTextEditor v-model="form.benefits" label="Benefits" /></UFormField>
          </form>
        </template>
        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton color="neutral" variant="outline" label="Cancel" @click="editOpen = false" />
            <UButton type="submit" form="admin-job-edit" label="Save changes" :loading="saving" />
          </div>
        </template>
      </UModal>
    </template>
  </USlideover>
</template>
