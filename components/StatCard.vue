<script setup lang="ts">
defineProps<{ label: string; value: string | number; icon?: string; hint?: string }>()
</script>

<template>
  <UCard>
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <p class="text-2xl font-bold tabular-nums">{{ value }}</p>
        <p class="text-sm text-muted">{{ label }}</p>
        <p v-if="hint" class="mt-1 text-xs text-dimmed">{{ hint }}</p>
      </div>
      <UIcon v-if="icon" :name="icon" class="size-5 shrink-0 text-primary" aria-hidden="true" />
    </div>
  </UCard>
</template>
