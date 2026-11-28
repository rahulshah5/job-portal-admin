<script setup lang="ts">
import type { FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Newsletter subscribers' })

interface Subscriber { id: number; email: string; confirmed_at: string | null; unsubscribed_at: string | null; created_at: string | null }

const { api } = useApi()
const toast = useToast()
const route = useRoute()
const dialogs = useAdminDialogs()
const table = useDataTable<Subscriber>('/admin/newsletter-subscribers')

const FILTERS: FilterField[] = [
  { key: 'q', label: 'Search', type: 'search', placeholder: 'Email' },
  // The API defaults to "subscribed" (everyone who has not unsubscribed) when no status is sent.
  { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Confirmed', value: 'confirmed' }, { label: 'Unconfirmed', value: 'unconfirmed' }, { label: 'Unsubscribed', value: 'unsubscribed' }, { label: 'Everyone', value: 'all' }] },
]
const COLUMNS = [
  { key: 'email', label: 'Email' },
  { key: 'state', label: 'Status' },
  { key: 'created_at', label: 'Subscribed' },
  { key: 'actions', label: 'Actions' },
]
const state = (s: Subscriber) => s.unsubscribed_at ? 'unsubscribed' : s.confirmed_at ? 'confirmed' : 'unconfirmed'

const exporting = ref(false)
async function exportCsv() {
  exporting.value = true
  try {
    const qs = new URLSearchParams(Object.entries({ status: route.query.status, q: route.query.q }).filter(([, v]) => typeof v === 'string' && v) as Array<[string, string]>).toString()
    const { url, filename } = await useAuthedBlob(`/admin/newsletter-subscribers/export${qs ? `?${qs}` : ''}`)
    saveBlob(url, filename)
  } catch (e) {
    toast.add({ title: 'Export failed', description: errorMessage(e), color: 'error' })
  } finally {
    exporting.value = false
  }
}

function unsubscribe(s: Subscriber) {
  dialogs.ask({ title: `Unsubscribe ${s.email}?`, description: 'They stop receiving the newsletter.', danger: true, success: 'Unsubscribed', run: () => api(`/admin/newsletter-subscribers/${s.id}/unsubscribe`, { method: 'POST' }), after: () => table.refresh() })
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h1 class="text-h1">Content</h1>
      <UButton color="neutral" variant="outline" icon="i-lucide-download" label="Export CSV" :loading="exporting" @click="exportCsv" />
    </div>
    <AdminCmsNav />
    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable caption="Newsletter subscribers" :columns="COLUMNS" :rows="table.rows.value" :meta="table.meta.value" :loading="table.status.value === 'pending'" empty="No subscribers match these filters." @page="table.setPage">
      <template #cell-email="{ row }"><span class="break-all">{{ row.email }}</span></template>
      <template #cell-state="{ row }"><UBadge :color="statusTone(state(row))" variant="subtle" :label="humanize(state(row))" /></template>
      <template #cell-created_at="{ row }">{{ dateTime(row.created_at) }}</template>
      <template #cell-actions="{ row }">
        <UButton v-if="!row.unsubscribed_at" size="sm" color="error" variant="outline" label="Unsubscribe" :aria-label="`Unsubscribe ${row.email}`" @click="unsubscribe(row)" />
      </template>
    </AdminDataTable>
    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
