<script setup lang="ts">
// Ink monogram tile + site name — the same mark as the candidate shell (CandidateShell.vue).
const { siteName } = useRuntimeConfig().public
</script>

<template>
  <NuxtLink to="/" class="flex shrink-0 items-center gap-2.5 rounded-md">
    <span class="grid size-8 place-items-center rounded-[5px] bg-inverted text-base font-semibold text-inverted" aria-hidden="true">{{ siteName.charAt(0) }}</span>
    <span class="text-lg font-semibold tracking-[-0.02em] text-highlighted">{{ siteName }}</span>
  </NuxtLink>
</template>
