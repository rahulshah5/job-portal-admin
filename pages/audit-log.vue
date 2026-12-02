<script setup lang="ts">
import type { AuditEntry, FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Audit log' })

const route = useRoute()
const table = useDataTable<AuditEntry>('/admin/audit-logs')

// The security log (sign-ins, 2FA and password changes) shares the endpoint; `log=security` switches it.
const isSecurity = computed(() => route.query.log === 'security')
const TABS = [{ label: 'Admin actions', value: 'admin' }, { label: 'Account security', value: 'security' }]
const tab = computed({
  get: () => (isSecurity.value ? 'security' : 'admin'),
  set: (v: string) => table.setFilter({ log: v === 'security' ? v : undefined, action: undefined }),
})

const FILTERS = computed<FilterField[]>(() => [
  { key: 'action', label: 'Action', type: 'search', placeholder: isSecurity.value ? 'e.g. auth.login_failed' : 'e.g. company.approved' },
  { key: 'admin_id', label: isSecurity.value ? 'User ID' : 'Admin ID', type: 'number' },
  { key: 'subject_type', label: 'Subject type', type: 'search', placeholder: 'e.g. App\\Models\\Company' },
  { key: 'from', label: 'From', type: 'date' },
  { key: 'to', label: 'To', type: 'date' },
])
const COLUMNS = computed(() => [
  { key: 'created_at', label: 'When' },
  { key: 'action', label: 'Action' },
  { key: 'admin', label: isSecurity.value ? 'User' : 'Admin' },
  { key: 'subject', label: 'Subject' },
  { key: 'properties', label: 'Details' },
])
const shortType = (t: string | null) => t ? t.split('\\').pop() : '—'
const hasProps = (p: AuditEntry['properties']) => !!p && Object.keys(p).length > 0
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Audit log</h1>
      <p class="mt-1 text-[15px] text-muted">{{ isSecurity ? 'Sign-ins, failed attempts, and two-factor and password changes for every account.' : 'Every action taken by an administrator.' }}</p>
    </div>

    <div class="mb-4 overflow-x-auto">
      <UTabs v-model="tab" :items="TABS" :content="false" size="sm" class="min-w-max" />
    </div>
    <AdminFilterBar :key="tab" :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      caption="Audit log"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      empty="No entries match these filters."
      @page="table.setPage"
    >
      <template #cell-created_at="{ row }"><span class="whitespace-nowrap">{{ dateTime(row.created_at) }}</span></template>
      <template #cell-action="{ row }"><code class="font-mono text-[13px]">{{ row.action }}</code></template>
      <template #cell-admin="{ row }">{{ row.admin?.name ?? '—' }}</template>
      <template #cell-subject="{ row }">{{ shortType(row.subject_type) }}<template v-if="row.subject_id"> #{{ row.subject_id }}</template></template>
      <template #cell-properties="{ row }">
        <details v-if="hasProps(row.properties)" class="max-w-md">
          <summary class="cursor-pointer text-[13px] text-muted hover:text-highlighted">Show properties</summary>
          <pre class="mt-2 max-h-64 overflow-auto rounded-md bg-elevated p-2 text-xs">{{ JSON.stringify(row.properties, null, 2) }}</pre>
        </details>
        <span v-else class="text-muted">—</span>
      </template>
    </AdminDataTable>
  </div>
</template>
