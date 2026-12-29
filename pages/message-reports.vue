<script setup lang="ts">
import type { FilterField, MessageReportRow } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Message reports' })

const { api } = useApi()
const toast = useToast()
const route = useRoute()
const table = useDataTable<MessageReportRow>('/admin/message-reports')

const FILTERS: FilterField[] = [
  { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Open', value: 'open' }, { label: 'Resolved', value: 'resolved' }, { label: 'Dismissed', value: 'dismissed' }] },
]
const COLUMNS = [
  { key: 'message', label: 'Message' },
  { key: 'reason', label: 'Reason' },
  { key: 'status', label: 'Status' },
  { key: 'created_at', label: 'Reported' },
]

const current = ref<MessageReportRow | null>(null)
const open = ref(false)
const action = ref('dismiss')
const note = ref('')
const error = ref('')
const busy = ref(false)

const actions = computed(() => [
  { label: 'Dismiss the report', value: 'dismiss' },
  { label: 'Mark as resolved', value: 'resolve' },
  ...(current.value?.message?.sender?.status === 'suspended' ? [] : [{ label: 'Suspend the sender', value: 'suspend_sender', description: 'Signs them out everywhere. They cannot log in until reactivated.' }]),
])

function select(row: MessageReportRow) {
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
    await api(`/admin/message-reports/${current.value!.id}/resolve`, { method: 'POST', body: { action: action.value, note: note.value.trim() || null } })
    toast.add({ title: action.value === 'dismiss' ? 'Report dismissed' : action.value === 'resolve' ? 'Report resolved' : 'Sender suspended', color: 'success' })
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
      <h1 class="text-h1">Message reports</h1>
      <p class="mt-1 text-[15px] text-muted">Messages reported by candidates and employers. You see the reported message only, not the rest of the conversation.</p>
    </div>

    <AdminFilterBar :fields="FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      caption="Message reports"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      selectable
      empty="No reports match these filters."
      @select="select"
      @page="table.setPage"
    >
      <template #cell-message="{ row }">
        <p class="line-clamp-1 max-w-md font-medium break-all text-highlighted">{{ row.message?.body || 'Attachment only' }}</p>
        <p class="text-[13px] text-muted">From {{ row.message?.sender?.name ?? 'a deleted account' }}</p>
      </template>
      <template #cell-reason="{ row }">{{ row.reason }}</template>
      <template #cell-status="{ row }"><UBadge :color="statusTone(row.status)" variant="subtle" :label="humanize(row.status)" /></template>
      <template #cell-created_at="{ row }">{{ dateTime(row.created_at) }}</template>
    </AdminDataTable>

    <UModal v-model:open="open" :title="current?.status === 'open' ? 'Resolve report' : 'Report'" :description="current ? `${current.reason} · reported by ${current.reporter?.name ?? 'a deleted account'}` : undefined">
      <template #body>
        <div v-if="current" class="space-y-4">
          <div v-if="current.message" class="rounded-lg border border-default p-3 text-sm">
            <p class="font-medium">{{ current.message.sender?.name ?? 'Deleted account' }}</p>
            <p class="text-muted">{{ [humanize(current.message.sender?.role), humanize(current.message.sender?.status), dateTime(current.message.sent_at)].filter(Boolean).join(' · ') }}</p>
            <p v-if="current.message.body" class="mt-2 max-h-60 overflow-y-auto break-words whitespace-pre-line">{{ current.message.body }}</p>
            <p v-if="current.message.attachments.length" class="mt-2 text-muted">Attachments: {{ current.message.attachments.join(', ') }}</p>
          </div>

          <form v-if="current.status === 'open'" id="resolve-form" class="space-y-4" @submit.prevent="resolve">
            <URadioGroup v-model="action" legend="Action" :items="actions" />
            <UFormField label="Note" :hint="action === 'suspend_sender' ? 'Required' : 'Optional'">
              <UTextarea v-model="note" :rows="3" maxlength="500" :required="action === 'suspend_sender'" class="w-full" />
            </UFormField>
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
          <UButton type="submit" form="resolve-form" :color="action === 'suspend_sender' ? 'error' : 'primary'" label="Confirm" :loading="busy" />
        </div>
      </template>
    </UModal>
  </div>
</template>
