<script setup lang="ts">
/** Chip-style list input: Enter (or a suggestion click) adds, the chip's × removes. Optional async suggestions. */
const model = defineModel<string[]>({ default: () => [] })
const props = withDefaults(defineProps<{
  placeholder?: string
  max?: number
  suggest?: (q: string) => Promise<string[]>
  ariaLabel?: string
  disabled?: boolean
}>(), { placeholder: 'Type and press Enter', max: 50, suggest: undefined, ariaLabel: undefined })

const query = ref('')
const suggestions = ref<string[]>([])
let debounce: ReturnType<typeof setTimeout> | undefined

watch(query, (q) => {
  clearTimeout(debounce)
  if (!props.suggest || !q.trim()) {
    suggestions.value = []
    return
  }
  debounce = setTimeout(async () => {
    try {
      const list = await props.suggest!(q.trim())
      suggestions.value = list.filter(s => !model.value.some(m => m.toLowerCase() === s.toLowerCase()))
    } catch {
      suggestions.value = []
    }
  }, 200)
})

function add(value: string) {
  const v = value.trim()
  query.value = ''
  suggestions.value = []
  if (!v || model.value.length >= props.max || model.value.some(m => m.toLowerCase() === v.toLowerCase())) return
  model.value = [...model.value, v]
}

function remove(index: number) {
  model.value = model.value.filter((_, i) => i !== index)
}
</script>

<template>
  <div class="space-y-2">
    <div v-if="model.length" class="flex flex-wrap gap-1">
      <UBadge v-for="(tag, i) in model" :key="tag" color="neutral" variant="subtle" class="gap-1">
        {{ tag }}
        <button
          v-if="!disabled"
          type="button"
          class="ml-0.5 rounded hover:text-error"
          :aria-label="`Remove ${tag}`"
          @click="remove(i)"
        >
          <UIcon name="i-lucide-x" class="size-3" />
        </button>
      </UBadge>
    </div>
    <div v-if="!disabled && model.length < max" class="relative">
      <UInput
        v-model="query"
        :placeholder="placeholder"
        :aria-label="ariaLabel"
        class="w-full"
        @keydown.enter.prevent="add(query)"
      />
      <ul v-if="suggestions.length" class="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-default bg-default shadow" role="listbox">
        <li
          v-for="s in suggestions"
          :key="s"
          role="option"
          :aria-selected="false"
          class="cursor-pointer px-3 py-1.5 text-sm hover:bg-elevated"
          @mousedown.prevent="add(s)"
        >
          {{ s }}
        </li>
      </ul>
    </div>
  </div>
</template>
