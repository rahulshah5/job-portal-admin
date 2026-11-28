<script setup lang="ts">
import type { AdminJob } from '~/types/admin'

/**
 * Moderation actions for one job. Only the actions the server's state machine accepts for the job's status
 * are offered; anything it still refuses comes back as a message in the dialog.
 */
const props = defineProps<{ job: AdminJob; featuredUntil: string | null }>()
const emit = defineEmits<{ changed: []; edit: [] }>()

const { api } = useApi()
const dialogs = useAdminDialogs()

const act = (action: string, body?: Record<string, unknown>) => api(`/admin/jobs/${props.job.id}/${action}`, { method: 'POST', body })
const done = () => emit('changed')

const removed = computed(() => !!props.job.deleted_at)
const pending = computed(() => props.job.status === 'pending_review')
const published = computed(() => props.job.status === 'published')

function approve() {
  dialogs.ask({ title: `Approve "${props.job.title}"?`, description: 'The job goes live and the employer is notified.', success: 'Job approved', run: () => act('approve'), after: done })
}
function reject() {
  dialogs.askReason({ title: `Reject "${props.job.title}"?`, label: 'Note to the employer', danger: true, success: 'Job rejected', run: note => act('reject', { note }), after: done })
}
function requestChanges() {
  dialogs.askReason({ title: 'Request changes', description: 'The job returns to draft and the employer sees your note.', label: 'What needs to change', success: 'Changes requested', run: note => act('request-changes', { note }), after: done })
}
function flag() {
  const on = !props.job.is_flagged
  dialogs.ask({ title: on ? 'Flag this job for follow-up?' : 'Clear the flag on this job?', success: on ? 'Job flagged' : 'Flag cleared', run: () => act(on ? 'flag' : 'unflag'), after: done })
}
function pause() {
  dialogs.ask({ title: `Pause "${props.job.title}"?`, description: 'It stops being listed until the employer reopens it.', success: 'Job paused', run: () => act('pause'), after: done })
}
function remove() {
  dialogs.askReason({ title: `Remove "${props.job.title}"?`, description: 'The job is taken down for good and any promotion ends.', label: 'Note', required: false, danger: true, success: 'Job removed', run: note => act('remove', { note: note || null }), after: done })
}
function feature() {
  dialogs.askReason({
    title: props.featuredUntil ? 'Extend the featured placement' : `Feature "${props.job.title}"`,
    description: props.featuredUntil ? `Featured until ${dateTime(props.featuredUntil)}; the days are added to that.` : 'The job is shown as Featured for this many days.',
    label: 'Days',
    type: 'number',
    min: 1,
    max: 365,
    initial: '7',
    success: 'Job featured',
    run: days => api(`/admin/jobs/${props.job.id}/feature`, { method: 'POST', body: { days: Number(days) } }),
    after: done,
  })
}
function unfeature() {
  dialogs.ask({ title: 'End the featured placement now?', success: 'Featured placement ended', run: () => api(`/admin/jobs/${props.job.id}/feature`, { method: 'DELETE' }), after: done })
}
</script>

<template>
  <div class="space-y-3">
    <p v-if="removed" class="text-sm text-muted">This job was removed {{ dateTime(job.deleted_at) }}.</p>
    <div v-else class="flex flex-wrap gap-2">
      <UButton v-if="pending" label="Approve job" @click="approve" />
      <UButton v-if="pending" color="error" variant="outline" label="Reject job" @click="reject" />
      <UButton v-if="pending" color="neutral" variant="outline" label="Request changes" @click="requestChanges" />
      <UButton color="neutral" variant="outline" icon="i-lucide-pencil" label="Edit job" @click="emit('edit')" />
      <UButton v-if="published" color="neutral" variant="outline" :label="featuredUntil ? 'Extend featured' : 'Feature job'" @click="feature" />
      <UButton v-if="featuredUntil" color="neutral" variant="outline" label="Unfeature job" @click="unfeature" />
      <UButton color="neutral" variant="outline" :label="job.is_flagged ? 'Unflag job' : 'Flag job'" @click="flag" />
      <UButton v-if="published" color="neutral" variant="outline" label="Pause job" @click="pause" />
      <UButton color="error" variant="ghost" label="Remove job" @click="remove" />
    </div>
    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
