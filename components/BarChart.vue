<script setup lang="ts">
/** Dependency-free vertical bar chart (SVG). Labels are shown for the first, middle and last bar only. */
const props = withDefaults(defineProps<{ data: Array<{ label: string; value: number }>; height?: number; ariaLabel?: string }>(), {
  height: 160,
  ariaLabel: 'Bar chart',
})

const max = computed(() => Math.max(1, ...props.data.map(d => d.value)))
const barWidth = computed(() => (props.data.length ? 100 / props.data.length : 100))
const labelled = computed(() => {
  const n = props.data.length
  return new Set([0, Math.floor((n - 1) / 2), n - 1])
})
</script>

<template>
  <figure>
    <svg
      :viewBox="`0 0 100 ${height}`"
      preserveAspectRatio="none"
      class="w-full"
      :style="{ height: `${height}px` }"
      role="img"
      :aria-label="ariaLabel"
    >
      <g v-for="(d, i) in data" :key="d.label">
        <rect
          :x="i * barWidth + barWidth * 0.15"
          :y="height - (d.value / max) * (height - 4)"
          :width="barWidth * 0.7"
          :height="(d.value / max) * (height - 4)"
          class="fill-primary"
          rx="0.5"
        >
          <title>{{ d.label }}: {{ d.value }}</title>
        </rect>
      </g>
    </svg>
    <figcaption class="mt-1 flex justify-between text-xs text-muted">
      <template v-for="(d, i) in data" :key="d.label">
        <span v-if="labelled.has(i)">{{ d.label }}</span>
      </template>
    </figcaption>
  </figure>
</template>
