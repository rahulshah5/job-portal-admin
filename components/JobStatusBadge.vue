<script setup lang="ts">
const props = defineProps<{ status: string }>()

const META: Record<string, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'neutral' },
  pending_review: { label: 'Pending review', color: 'warning' },
  published: { label: 'Published', color: 'success' },
  paused: { label: 'Paused', color: 'info' },
  expired: { label: 'Expired', color: 'neutral' },
  closed: { label: 'Closed', color: 'neutral' },
  rejected: { label: 'Rejected', color: 'error' },
}
const meta = computed(() => META[props.status] ?? { label: props.status, color: 'neutral' })
</script>

<template>
  <UBadge :color="(meta.color as any)" variant="subtle" :label="meta.label" />
</template>
