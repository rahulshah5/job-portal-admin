<script setup lang="ts">
import type { FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Company reviews' })

interface Review { id: number; rating: number; title: string | null; body: string; status: string; company: { id: number; name: string; slug: string } | null; reviewer: { id: number; name: string; email: string } | null; created_at: string | null }

const { api } = useApi()
const route = useRoute()
const dialogs = useAdminDialogs()
const table = useDataTable<Review>('/admin/reviews')

const FILTERS: FilterField[] = [
  { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Pending', value: 'pending' }, { label: 'Approved', value: 'approved' }, { label: 'Rejected', value: 'rejected' }] },
  { key: 'company_id', label: 'Company ID', type: 'number' },
]
const COLUMNS = [
  { key: 'review', label: 'Review' },
  { key: 'company', label: 'Company' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions' },
]

function moderate(r: Review, to: 'approve' | 'reject') {
  dialogs.ask({
    title: to === 'approve' ? 'Publish this review?' : 'Reject this review?',
    description: to === 'approve' ? 'It appears on the company page.' : 'It is hidden from the company page.',
    danger: to === 'reject',
    success: to === 'approve' ? 'Review approved' : 'Review rejected',
    run: () => api(`/admin/reviews/${r.id}/${to}`, { method: 'POST' }),
    after: () => table.refresh(),
  })
}
</script>

<template>
  <div>
    <h1 class="text-h1 mb-4">Content</h1>
    <AdminCmsNav />
    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable caption="Company reviews" :columns="COLUMNS" :rows="table.rows.value" :meta="table.meta.value" :loading="table.status.value === 'pending'" empty="No reviews match these filters." @page="table.setPage">
      <template #cell-review="{ row }">
        <p class="font-medium text-highlighted"><span :aria-label="`${row.rating} out of 5`">{{ '★'.repeat(row.rating) }}<span class="text-dimmed" aria-hidden="true">{{ '★'.repeat(5 - row.rating) }}</span></span> {{ row.title }}</p>
        <p class="line-clamp-3 max-w-lg text-[13.5px]">{{ row.body }}</p>
        <p class="text-[13px] text-muted">{{ row.reviewer?.name ?? 'Deleted account' }} · {{ dateTime(row.created_at) }}</p>
      </template>
      <template #cell-company="{ row }">
        <NuxtLink v-if="row.company" :to="siteLink(`/companies/${row.company.slug}`)" target="_blank" class="hover:underline">{{ row.company.name }}</NuxtLink>
      </template>
      <template #cell-status="{ row }"><UBadge :color="statusTone(row.status)" variant="subtle" :label="humanize(row.status)" /></template>
      <template #cell-actions="{ row }">
        <div class="flex gap-2">
          <UButton v-if="row.status !== 'approved'" size="sm" label="Approve" :aria-label="`Approve review by ${row.reviewer?.name ?? 'reviewer'}`" @click="moderate(row, 'approve')" />
          <UButton v-if="row.status !== 'rejected'" size="sm" color="error" variant="outline" label="Reject" :aria-label="`Reject review by ${row.reviewer?.name ?? 'reviewer'}`" @click="moderate(row, 'reject')" />
        </div>
      </template>
    </AdminDataTable>
    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
