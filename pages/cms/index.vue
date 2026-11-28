<script setup lang="ts">
import type { AdminPost, FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Blog posts' })

const { api } = useApi()
const route = useRoute()
const dialogs = useAdminDialogs()
const table = useDataTable<AdminPost>('/admin/blog/posts')

const FILTERS: FilterField[] = [
  { key: 'q', label: 'Search', type: 'search', placeholder: 'Title' },
  { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Draft', value: 'draft' }, { label: 'Scheduled', value: 'scheduled' }, { label: 'Published', value: 'published' }] },
]
const COLUMNS = [
  { key: 'title', label: 'Title' },
  { key: 'status', label: 'Status' },
  { key: 'published_at', label: 'Publish date' },
  { key: 'updated_at', label: 'Updated' },
  { key: 'actions', label: 'Actions' },
]

function remove(p: AdminPost) {
  dialogs.ask({ title: `Delete "${p.title}"?`, description: 'The post and its featured image are deleted.', danger: true, success: 'Post deleted', run: () => api(`/admin/blog/posts/${p.id}`, { method: 'DELETE' }), after: () => table.refresh() })
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-h1">Content</h1>
        <p class="mt-1 text-[15px] text-muted">Blog posts, pages and what visitors see about the site.</p>
      </div>
      <UButton to="/cms/posts/new" icon="i-lucide-plus" label="New post" />
    </div>
    <AdminCmsNav />

    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable caption="Blog posts" :columns="COLUMNS" :rows="table.rows.value" :meta="table.meta.value" :loading="table.status.value === 'pending'" empty="No posts yet." @page="table.setPage">
      <template #cell-title="{ row }">
        <NuxtLink :to="`/cms/posts/${row.id}`" class="font-medium text-highlighted hover:underline">{{ row.title }}</NuxtLink>
        <p class="text-[13px] text-muted">{{ row.category?.name ?? 'No category' }} · {{ row.author.name }}</p>
      </template>
      <template #cell-status="{ row }"><UBadge :color="statusTone(row.status)" variant="subtle" :label="humanize(row.status)" /></template>
      <template #cell-published_at="{ row }">{{ dateTime(row.published_at) }}</template>
      <template #cell-updated_at="{ row }">{{ dateTime(row.updated_at) }}</template>
      <template #cell-actions="{ row }">
        <div class="flex gap-2">
          <UButton size="sm" color="neutral" variant="outline" label="Edit" :to="`/cms/posts/${row.id}`" :aria-label="`Edit ${row.title}`" />
          <UButton size="sm" color="error" variant="outline" label="Delete" :aria-label="`Delete ${row.title}`" @click="remove(row)" />
        </div>
      </template>
    </AdminDataTable>

    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
