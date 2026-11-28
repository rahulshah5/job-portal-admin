<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Featured jobs' })

interface FeaturedRow {
  id: number
  source: string
  starts_at: string
  ends_at: string
  days_remaining: number
  job: { id: number; title: string; slug: string; status: string }
  company: { id: number; name: string; slug: string } | null
}

const { api } = useApi()
const dialogs = useAdminDialogs()
const { data, status, error, refresh } = await useAsyncData('admin-featured', () => api<{ data: FeaturedRow[] }>('/admin/featured-jobs').then(r => r.data))

const COLUMNS = [
  { key: 'job', label: 'Job' },
  { key: 'source', label: 'Source' },
  { key: 'ends_at', label: 'Ends' },
  { key: 'days_remaining', label: 'Days left' },
  { key: 'actions', label: 'Actions' },
]
const SOURCES: Record<string, string> = { admin: 'Admin', plan: 'Plan credit', payment: 'Paid' }

function extend(row: FeaturedRow) {
  dialogs.askReason({
    title: `Extend "${row.job.title}"`,
    description: `Featured until ${dateTime(row.ends_at)}; the days are added to that.`,
    label: 'Days',
    type: 'number',
    min: 1,
    max: 365,
    initial: '7',
    success: 'Featured placement extended',
    run: days => api(`/admin/jobs/${row.job.id}/feature`, { method: 'POST', body: { days: Number(days) } }),
    after: () => refresh(),
  })
}

function end(row: FeaturedRow) {
  dialogs.ask({
    title: `End the featured placement for "${row.job.title}"?`,
    danger: true,
    success: 'Featured placement ended',
    run: () => api(`/admin/jobs/${row.job.id}/feature`, { method: 'DELETE' }),
    after: () => refresh(),
  })
}
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Featured jobs</h1>
      <p class="mt-1 text-[15px] text-muted">Jobs currently featured, from admin placements, plan credits and paid promotions. Feature a new job from its drawer on the Jobs page.</p>
    </div>
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" class="mb-4" />

    <AdminDataTable caption="Featured jobs" :columns="COLUMNS" :rows="data ?? []" :loading="status === 'pending'" empty="No jobs are featured right now.">
      <template #cell-job="{ row }">
        <NuxtLink :to="siteLink(`/jobs/${row.job.slug}`)" target="_blank" class="font-medium text-highlighted hover:underline">{{ row.job.title }}</NuxtLink>
        <p class="text-[13px] text-muted">{{ row.company?.name ?? '—' }}</p>
      </template>
      <template #cell-source="{ row }">{{ SOURCES[row.source] ?? humanize(row.source) }}</template>
      <template #cell-ends_at="{ row }">{{ dateTime(row.ends_at) }}</template>
      <template #cell-actions="{ row }">
        <div class="flex gap-2">
          <UButton size="sm" color="neutral" variant="outline" label="Extend" :aria-label="`Extend ${row.job.title}`" @click="extend(row)" />
          <UButton size="sm" color="error" variant="outline" label="End" :aria-label="`End featured placement for ${row.job.title}`" @click="end(row)" />
        </div>
      </template>
    </AdminDataTable>

    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
