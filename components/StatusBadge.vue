<script setup lang="ts">
import { statusChipClass, statusLabel } from '~/utils/pipeline'

const props = defineProps<{ status: string }>()

const label = computed(() => statusLabel(props.status))
const chipClass = computed(() => statusChipClass(props.status))
</script>

<template>
  <UBadge
    color="neutral"
    variant="outline"
    :label="label"
    :class="['rounded-[5px] px-2.5 py-1 text-[12.5px]/4 font-medium ring-1 ring-inset', chipClass]"
  />
</template>
