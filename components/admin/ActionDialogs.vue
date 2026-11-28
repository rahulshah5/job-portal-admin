<script setup lang="ts">
import type { AdminDialogs } from '~/composables/useAdminDialogs'

/** Renders the ConfirmAction and ReasonModal driven by useAdminDialogs(). */
const props = defineProps<{ state: AdminDialogs }>()
const s = props.state
</script>

<template>
  <AdminConfirmAction
    v-if="s.confirm"
    v-model:open="s.confirmOpen"
    :title="s.confirm.title"
    :description="s.confirm.description"
    :danger="s.confirm.danger"
    :success="s.confirm.success"
    :run="s.confirm.run"
    @done="(r: unknown) => s.confirm?.after?.(r)"
  />
  <AdminReasonModal
    v-if="s.reason"
    v-model:open="s.reasonOpen"
    :title="s.reason.title"
    :description="s.reason.description"
    :label="s.reason.label"
    :required="s.reason.required ?? true"
    :type="s.reason.type ?? 'textarea'"
    :min="s.reason.min"
    :max="s.reason.max"
    :initial="s.reason.initial ?? ''"
    :maxlength="s.reason.maxlength ?? 1000"
    :danger="s.reason.danger"
    :success="s.reason.success"
    :run="s.reason.run"
    @done="(r: unknown) => s.reason?.after?.(r)"
  />
</template>
