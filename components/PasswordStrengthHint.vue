<script setup lang="ts">
import type { PasswordTone } from '~/utils/passwordStrength'

// Strength guidance under a new-password field. Advice only — the server rules are unchanged.
const props = defineProps<{ password: string, meter?: boolean }>()
const strength = computed(() => passwordStrength(props.password))

const TEXT: Record<PasswordTone, string> = { error: 'text-error', warning: 'text-warning', success: 'text-success' }
const BAR: Record<PasswordTone, string> = { error: 'bg-error', warning: 'bg-warning', success: 'bg-success' }
</script>

<template>
  <span class="block">
    <span v-if="meter" class="mb-2 flex gap-1" aria-hidden="true">
      <span
        v-for="n in 4"
        :key="n"
        class="h-1 flex-1 rounded-full"
        :class="strength.tone && n <= strength.score ? BAR[strength.tone] : 'bg-accented'"
      />
    </span>
    <span v-if="strength.tone" class="block font-medium" :class="TEXT[strength.tone]">{{ strength.label }}</span>
    <span v-else class="block">At least 8 characters, with upper and lowercase letters and a number.</span>
  </span>
</template>
