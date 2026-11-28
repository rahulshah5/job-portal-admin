<script setup lang="ts">
import type { AdminJob, FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Jobs' })

const route = useRoute()
const router = useRouter()
const table = useDataTable<AdminJob>('/admin/jobs')

// Tabs are views over the same list: a status filter, or the flagged / reported switches.
const TABS = [
  { label: 'Pending review', value: 'pending' },
  { label: 'All', value: 'all' },
  { label: 'Flagged', value: 'flagged' },
  { label: 'Reported', value: 'reported' },
]
const tab = computed({
  get: () => route.query.flagged ? 'flagged' : route.query.reported ? 'reported' : route.query.status === 'pending_review' ? 'pending' : 'all',
  set: (v: string) => {
    table.setFilter({
      status: v === 'pending' ? 'pending_review' : undefined,
      flagged: v === 'flagged' ? '1' : undefined,
      reported: v === 'reported' ? '1' : undefined,
    })
  },
})

const STATUSES = ['draft', 'pending_review', 'published', 'paused', 'expired', 'closed', 'rejected']
const FILTERS: FilterField[] = [
  { key: 'q', label: 'Search', type: 'search', placeholder: 'Job title' },
  { key: 'company', label: 'Company', type: 'search', placeholder: 'Company name or ID' },
  { key: 'status', label: 'Status', type: 'select', options: STATUSES.map(v => ({ label: humanize(v), value: v })) },
]
const COLUMNS = [
  { key: 'title', label: 'Job' },
  { key: 'status', label: 'Status' },
  { key: 'open_reports_count', label: 'Reports' },
  { key: 'created_at', label: 'Created' },
]

const selected = ref<number | null>(null)
const drawerOpen = ref(false)
function select(row: AdminJob) {
  selected.value = row.id
  drawerOpen.value = true
}

// Deep link from a duplicate hint: ?id=123 opens that job's drawer.
watch(() => route.query.id, (id) => {
  if (id && /^\d+$/.test(String(id))) {
    selected.value = Number(id)
    drawerOpen.value = true
    router.replace({ query: { ...route.query, id: undefined } })
  }
}, { immediate: true })
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Jobs</h1>
      <p class="mt-1 text-[15px] text-muted">Review new listings, act on reports and edit live jobs.</p>
    </div>

    <div class="mb-4 overflow-x-auto">
      <UTabs v-model="tab" :items="TABS" :content="false" size="sm" class="min-w-max" />
    </div>
    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      caption="Jobs"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      selectable
      empty="No jobs match these filters."
      @select="select"
      @page="table.setPage"
    >
      <template #cell-title="{ row }">
        <p class="font-medium text-highlighted">{{ row.title }}</p>
        <p class="text-[13px] text-muted">{{ row.company?.name ?? '—' }}<template v-if="row.city"> · {{ row.city }}</template></p>
        <p v-if="row.moderation_note?.startsWith('Possible duplicate')" class="mt-1"><UBadge color="warning" variant="subtle" size="sm" icon="i-lucide-copy" label="Possible duplicate" /></p>
      </template>
      <template #cell-status="{ row }">
        <div class="flex flex-wrap gap-1">
          <JobStatusBadge :status="row.status" />
          <UBadge v-if="row.is_flagged" color="warning" variant="subtle" label="Flagged" />
          <UBadge v-if="row.deleted_at" color="error" variant="subtle" label="Removed" />
        </div>
      </template>
      <template #cell-open_reports_count="{ row }">{{ row.open_reports_count ?? 0 }}</template>
      <template #cell-created_at="{ row }">{{ dateTime(row.created_at) }}</template>
    </AdminDataTable>

    <AdminJobDrawer v-model:open="drawerOpen" :job-id="selected" @changed="table.refresh()" />
  </div>
</template>
