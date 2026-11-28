<script setup lang="ts">
import type { AdminUser, FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Users' })

const { api } = useApi()
const route = useRoute()
const table = useDataTable<AdminUser>('/admin/users')
const dialogs = useAdminDialogs()

const FILTERS: FilterField[] = [
  { key: 'q', label: 'Search', type: 'search', placeholder: 'Name, email or phone' },
  { key: 'role', label: 'Role', type: 'select', options: [{ label: 'Candidate', value: 'candidate' }, { label: 'Employer', value: 'employer' }, { label: 'Admin', value: 'admin' }] },
  { key: 'status', label: 'Status', type: 'select', options: ['active', 'pending_approval', 'suspended', 'deactivated'].map(v => ({ label: humanize(v), value: v })) },
]
const COLUMNS = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'role', label: 'Role' },
  { key: 'status', label: 'Status' },
  { key: 'created_at', label: 'Joined', sortable: true },
  { key: 'last_login_at', label: 'Last login', sortable: true },
]

// The API sorts each key in one fixed direction (name A–Z, dates newest first); clicking again clears it.
const currentSort = computed(() => (typeof route.query.sort === 'string' ? route.query.sort : undefined))
const sortBy = (key: string) => table.setFilter({ sort: route.query.sort === key ? undefined : key })

const selectedId = ref<number | null>(null)
const open = ref(false)
const { data: detail, refresh: refreshDetail } = useAsyncData('admin-user', () => selectedId.value ? api<{ user: AdminUser }>(`/admin/users/${selectedId.value}`).then(r => r.user) : Promise.resolve(null), { watch: [selectedId], immediate: false })

function select(row: AdminUser) {
  selectedId.value = row.id
  open.value = true
}

async function changed() {
  await Promise.all([table.refresh(), refreshDetail()])
}

function suspend(u: AdminUser) {
  dialogs.askReason({
    title: `Suspend ${u.name}?`,
    description: 'They are signed out everywhere and cannot log in until reactivated.',
    label: 'Reason',
    maxlength: 500,
    danger: true,
    success: 'User suspended',
    run: reason => api(`/admin/users/${u.id}/suspend`, { method: 'POST', body: { reason } }),
    after: changed,
  })
}

function activate(u: AdminUser) {
  dialogs.ask({
    title: `Reactivate ${u.name}?`,
    description: 'They will be able to log in again.',
    success: 'User reactivated',
    run: () => api(`/admin/users/${u.id}/activate`, { method: 'POST' }),
    after: changed,
  })
}

function remove(u: AdminUser) {
  dialogs.ask({
    title: `Delete ${u.name}?`,
    description: 'The account is deleted and all of its sessions are revoked.',
    danger: true,
    success: 'User deleted',
    run: () => api(`/admin/users/${u.id}`, { method: 'DELETE' }),
    after: async () => { open.value = false; await table.refresh() },
  })
}
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Users</h1>
      <p class="mt-1 text-[15px] text-muted">Every candidate, employer and admin account.</p>
    </div>

    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      caption="Users"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      :sort="currentSort"
      selectable
      @select="select"
      @sort="sortBy"
      @page="table.setPage"
    >
      <template #cell-name="{ row }">
        <p class="font-medium text-highlighted">{{ row.name }}</p>
        <p class="text-[13px] text-muted">{{ row.email }}</p>
      </template>
      <template #cell-role="{ row }">{{ humanize(row.role) }}<span v-if="row.company" class="block text-[13px] text-muted">{{ row.company.name }}</span></template>
      <template #cell-status="{ row }"><UBadge :color="statusTone(row.status)" variant="subtle" :label="humanize(row.status)" /></template>
      <template #cell-created_at="{ row }">{{ dateTime(row.created_at) }}</template>
      <template #cell-last_login_at="{ row }">{{ dateTime(row.last_login_at) }}</template>
    </AdminDataTable>

    <USlideover v-model:open="open" :title="detail?.name ?? 'User'" :description="detail?.email" :ui="{ content: 'w-full sm:max-w-lg' }">
      <template #body>
        <div v-if="detail" class="space-y-5">
          <dl class="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="text-muted">Role</dt><dd>{{ humanize(detail.role) }}</dd>
            <dt class="text-muted">Status</dt><dd><UBadge :color="statusTone(detail.status)" variant="subtle" :label="humanize(detail.status)" /></dd>
            <dt class="text-muted">Phone</dt><dd>{{ detail.phone ?? '—' }}</dd>
            <dt class="text-muted">Email verified</dt><dd>{{ detail.email_verified ? 'Yes' : 'No' }}</dd>
            <dt class="text-muted">Two-factor</dt><dd>{{ detail.two_factor_enabled ? 'On' : 'Off' }}</dd>
            <dt class="text-muted">Joined</dt><dd>{{ dateTime(detail.created_at) }}</dd>
            <dt class="text-muted">Last login</dt><dd>{{ dateTime(detail.last_login_at) }}</dd>
            <template v-if="detail.applications_count !== undefined"><dt class="text-muted">Applications</dt><dd>{{ detail.applications_count }}</dd></template>
            <template v-if="detail.tokens_count !== undefined"><dt class="text-muted">Active sessions</dt><dd>{{ detail.tokens_count }}</dd></template>
            <template v-if="detail.company">
              <dt class="text-muted">Company</dt>
              <dd><NuxtLink :to="`/employers?q=${encodeURIComponent(detail.company.name)}`" class="underline">{{ detail.company.name }}</NuxtLink> ({{ humanize(detail.company.approval_status) }})</dd>
            </template>
          </dl>

          <UAlert v-if="detail.role === 'admin'" color="neutral" variant="subtle" icon="i-lucide-lock" description="Administrator accounts are read-only here; they are managed from the server console." />
          <div v-else class="flex flex-wrap gap-2">
            <UButton v-if="detail.status === 'suspended'" label="Reactivate" @click="activate(detail)" />
            <UButton v-else color="error" variant="outline" label="Suspend" @click="suspend(detail)" />
            <UButton color="error" variant="ghost" label="Delete" @click="remove(detail)" />
          </div>
        </div>
        <p v-else class="text-muted">Loading…</p>
      </template>
    </USlideover>

    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
