<script setup lang="ts">
import type { FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Applications' })

interface AdminApplication {
  id: number
  status: string
  applied_at: string | null
  candidate: { id: number; name: string } | null
  job: { id: number; title: string } | null
  employer: { id: number; name: string } | null
}

const route = useRoute()
const table = useDataTable<AdminApplication>('/admin/applications')

const FILTERS: FilterField[] = [
  { key: 'q', label: 'Candidate', type: 'search', placeholder: 'Candidate name' },
  { key: 'job_id', label: 'Job ID', type: 'number' },
  { key: 'company_id', label: 'Company ID', type: 'number' },
  { key: 'status', label: 'Status', type: 'select', options: ['applied', 'viewed', 'screening', 'shortlisted', 'interview', 'selected', 'rejected', 'withdrawn'].map(v => ({ label: humanize(v), value: v })) },
  { key: 'from', label: 'Applied from', type: 'date' },
  { key: 'to', label: 'Applied to', type: 'date' },
]
const COLUMNS = [
  { key: 'candidate', label: 'Candidate' },
  { key: 'job', label: 'Job' },
  { key: 'status', label: 'Status' },
  { key: 'applied_at', label: 'Applied' },
]
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Applications</h1>
      <p class="mt-1 text-[15px] text-muted">Read-only view of every application on the platform.</p>
    </div>

    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      caption="Applications"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      empty="No applications match these filters."
      @page="table.setPage"
    >
      <template #cell-candidate="{ row }">{{ row.candidate?.name ?? 'Deleted account' }}</template>
      <template #cell-job="{ row }">
        <p class="font-medium text-highlighted">{{ row.job?.title ?? '—' }}</p>
        <p class="text-[13px] text-muted">{{ row.employer?.name ?? '—' }}</p>
      </template>
      <template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
      <template #cell-applied_at="{ row }">{{ dateTime(row.applied_at) }}</template>
    </AdminDataTable>
  </div>
</template>
