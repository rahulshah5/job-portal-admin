<script setup lang="ts">
import type { AdminCompany, FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Employers' })

const route = useRoute()
const table = useDataTable<AdminCompany>('/admin/companies')

const TABS = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Suspended', value: 'suspended' },
]
const tab = computed({
  get: () => (route.query.approval_status as string | undefined) ?? 'all',
  set: (v: string) => { table.setFilter({ approval_status: v === 'all' ? undefined : v }) },
})

const FILTERS: FilterField[] = [
  { key: 'q', label: 'Search', type: 'search', placeholder: 'Name, email or registration no.' },
  { key: 'verified', label: 'Verification', type: 'select', options: [{ label: 'Verified', value: '1' }, { label: 'Not verified', value: '0' }] },
]
const COLUMNS = [
  { key: 'name', label: 'Company' },
  { key: 'owner', label: 'Owner' },
  { key: 'approval_status', label: 'Status' },
  { key: 'jobs_count', label: 'Jobs' },
  { key: 'created_at', label: 'Registered' },
]

const selected = ref<number | null>(null)
const drawerOpen = ref(false)
function select(row: AdminCompany) {
  selected.value = row.id
  drawerOpen.value = true
}
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Employers</h1>
      <p class="mt-1 text-[15px] text-muted">Approve new companies, review documents and manage verification.</p>
    </div>

    <div class="mb-4 overflow-x-auto">
      <UTabs v-model="tab" :items="TABS" :content="false" size="sm" class="min-w-max" />
    </div>
    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      caption="Companies"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      selectable
      empty="No companies match these filters."
      @select="select"
      @page="table.setPage"
    >
      <template #cell-name="{ row }">
        <p class="font-medium text-highlighted">{{ row.name }}<UIcon v-if="row.is_verified" name="i-lucide-badge-check" class="ml-1 size-4 align-[-2px]" aria-label="Verified" /></p>
        <p class="text-[13px] text-muted">{{ row.city ?? '—' }}</p>
      </template>
      <template #cell-owner="{ row }">
        <p>{{ row.owner?.name ?? '—' }}</p>
        <p class="text-[13px] text-muted">{{ row.owner?.email ?? row.email }}</p>
      </template>
      <template #cell-approval_status="{ row }"><UBadge :color="statusTone(row.approval_status)" variant="subtle" :label="humanize(row.approval_status)" /></template>
      <template #cell-created_at="{ row }">{{ dateTime(row.created_at) }}</template>
    </AdminDataTable>

    <AdminCompanyDrawer v-model:open="drawerOpen" :company-id="selected" @changed="table.refresh()" />
  </div>
</template>
