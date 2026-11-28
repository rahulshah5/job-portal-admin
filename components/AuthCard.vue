<script setup lang="ts">
// Centred auth card (v4 "Onboarding & authentication"): monogram tile, H1, subtitle, one job per screen.
withDefaults(defineProps<{ title: string, subtitle?: string, wide?: boolean, centered?: boolean }>(), { subtitle: undefined })
const { siteName } = useRuntimeConfig().public
</script>

<template>
  <div
    class="mx-auto w-full rounded-lg border border-default bg-default px-5 py-6 sm:p-7"
    :class="[wide ? 'max-w-[720px]' : 'max-w-[420px]', centered && 'text-center']"
  >
    <slot name="icon">
      <NuxtLink
        to="/"
        class="mb-[18px] inline-grid size-[30px] place-items-center rounded-[5px] bg-inverted text-[15px] font-semibold leading-none text-inverted"
      >
        <span aria-hidden="true">{{ siteName.charAt(0) }}</span>
        <span class="sr-only">{{ siteName }} home</span>
      </NuxtLink>
    </slot>
    <h1 class="text-[22px] font-medium leading-tight tracking-[-0.022em] text-highlighted">{{ title }}</h1>
    <p v-if="subtitle || $slots.subtitle" class="mt-1.5 text-body-sm text-muted">
      <slot name="subtitle">{{ subtitle }}</slot>
    </p>
    <div class="mt-5">
      <slot />
    </div>
  </div>
</template>
