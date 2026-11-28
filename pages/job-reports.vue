<script setup lang="ts">
import type { FilterField, JobReportRow } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Job reports' })

const { api } = useApi()
const toast = useToast()
const route = useRoute()
const table = useDataTable<JobReportRow>('/admin/job-reports')

const FILTERS: FilterField[] = [
  { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Open', value: 'open' }, { label: 'Resolved', value: 'resolved' }, { label: 'Dismissed', value: 'dismissed' }] },
  { key: 'reason', label: 'Reason', type: 'select', options: ['fake_job', 'scam', 'incorrect_information', 'duplicate_listing', 'discrimination', 'inappropriate_content', 'company_impersonation', 'other'].map(v => ({ label: humanize(v), value: v })) },
]
const COLUMNS = [
  { key: 'job', label: 'Job' },
  { key: 'reason', label: 'Reason' },
  { key: 'status', label: 'Status' },
  { key: 'created_at', label: 'Reported' },
]

const ACTIONS = [
  { label: 'Dismiss the report', value: 'dismiss' },
  { label: 'Pause the job', value: 'pause_job' },
  { label: 'Remove the job', value: 'remove_job' },
  { label: 'Suspend the employer', value: 'suspend_employer' },
]

const current = ref<JobReportRow | null>(null)
const open = ref(false)
const action = ref('dismiss')
const note = ref('')
const error = ref('')
const busy = ref(false)

function select(row: JobReportRow) {
  current.value = row
  action.value = 'dismiss'
  note.value = ''
  error.value = ''
  open.value = true
}

async function resolve() {
  busy.value = true
  error.value = ''
  try {
    const res = await api<{ report: JobReportRow }>(`/admin/job-reports/${current.value!.id}/resolve`, { method: 'POST', body: { action: action.value, note: note.value || null } })
    current.value = res.report
    toast.add({ title: action.value === 'dismiss' ? 'Report dismissed' : 'Report resolved', color: 'success' })
    open.value = false
    await table.refresh()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Job reports</h1>
      <p class="mt-1 text-[15px] text-muted">Reports from candidates about jobs that may break the rules.</p>
    </div>

    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      caption="Job reports"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      selectable
      empty="No reports match these filters."
      @select="select"
      @page="table.setPage"
    >
      <template #cell-job="{ row }">
        <p class="font-medium text-highlighted">{{ row.job?.title ?? 'Deleted job' }}</p>
        <p class="text-[13px] text-muted">{{ row.job?.company?.name ?? '—' }}</p>
      </template>
      <template #cell-reason="{ row }">{{ humanize(row.reason) }}</template>
      <template #cell-status="{ row }"><UBadge :color="statusTone(row.status)" variant="subtle" :label="humanize(row.status)" /></template>
      <template #cell-created_at="{ row }">{{ dateTime(row.created_at) }}</template>
    </AdminDataTable>

    <UModal v-model:open="open" :title="current?.status === 'open' ? 'Resolve report' : 'Report'" :description="current ? `${humanize(current.reason)} · reported by ${current.reporter?.name ?? 'anonymous'}` : undefined">
      <template #body>
        <div v-if="current" class="space-y-4">
          <div v-if="current.job" class="rounded-lg border border-default p-3 text-sm">
            <p class="font-medium">{{ current.job.title }}</p>
            <p class="text-muted">{{ current.job.company?.name }} · {{ humanize(current.job.status) }}</p>
            <UButton :to="`/jobs?id=${current.job.id}`" variant="link" color="neutral" class="mt-1 p-0" label="Open the job" />
          </div>
          <p v-if="current.details" class="text-sm">{{ current.details }}</p>

          <form v-if="current.status === 'open'" id="resolve-form" class="space-y-4" @submit.prevent="resolve">
            <URadioGroup v-model="action" legend="Action" :items="ACTIONS" />
            <UFormField label="Note" hint="Optional"><UTextarea v-model="note" :rows="3" maxlength="1000" class="w-full" /></UFormField>
            <UAlert v-if="error" color="error" variant="subtle" :description="error" role="alert" />
          </form>
          <div v-else class="text-sm">
            <p>{{ humanize(current.status) }} {{ dateTime(current.reviewed_at) }}</p>
            <p v-if="current.resolution_note" class="text-muted">{{ current.resolution_note }}</p>
          </div>
        </div>
      </template>
      <template v-if="current?.status === 'open'" #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Cancel" @click="open = false" />
          <UButton type="submit" form="resolve-form" :color="action === 'dismiss' ? 'primary' : 'error'" label="Confirm" :loading="busy" />
        </div>
      </template>
    </UModal>
  </div>
</template>
