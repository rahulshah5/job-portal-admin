<script setup lang="ts">
import type { FilterField } from '~/types/admin'

/**
 * Filter inputs for an admin list. Values are read from (and written back to) the URL query through
 * useDataTable's setFilter, so the bar is stateless apart from the debounced search text.
 */
const props = defineProps<{ fields: FilterField[]; values: Record<string, unknown> }>()
const emit = defineEmits<{ change: [patch: Record<string, unknown>] }>()

const ALL = '__all'
const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))

// Search inputs keep local text and emit after a pause, so every keystroke doesn't hit the API.
const search = reactive<Record<string, string>>({})
watchEffect(() => {
  for (const f of props.fields) if (f.type === 'search' && search[f.key] === undefined) search[f.key] = str(props.values[f.key])
})
const emitSearch = useDebounceFn((key: string) => emit('change', { [key]: search[key] || undefined }), 350)

function onSelect(key: string, value: string) {
  emit('change', { [key]: value === ALL ? undefined : value })
}

const hasActive = computed(() => props.fields.some(f => str(props.values[f.key]) !== ''))
function reset() {
  for (const f of props.fields) if (f.type === 'search') search[f.key] = ''
  emit('change', Object.fromEntries(props.fields.map(f => [f.key, undefined])))
}
</script>

<template>
  <div class="mb-4 flex flex-wrap items-end gap-3" role="search">
    <template v-for="f in fields" :key="f.key">
      <UFormField v-if="f.type === 'search'" :label="f.label" class="w-full sm:w-64">
        <UInput
          v-model="search[f.key]"
          icon="i-lucide-search"
          :placeholder="f.placeholder"
          class="w-full"
          @update:model-value="emitSearch(f.key)"
        />
      </UFormField>
      <UFormField v-else-if="f.type === 'select'" :label="f.label" class="w-full sm:w-48">
        <USelect
          :model-value="str(values[f.key]) || ALL"
          :items="[{ label: 'All', value: ALL }, ...(f.options ?? [])]"
          class="w-full"
          @update:model-value="(v: string) => onSelect(f.key, v)"
        />
      </UFormField>
      <UFormField v-else :label="f.label" class="w-full sm:w-44">
        <UInput
          :model-value="str(values[f.key])"
          :type="f.type"
          :placeholder="f.placeholder"
          class="w-full"
          @change="(e: Event) => emit('change', { [f.key]: (e.target as HTMLInputElement).value || undefined })"
        />
      </UFormField>
    </template>
    <UButton v-if="hasActive" color="neutral" variant="ghost" label="Clear filters" @click="reset" />
  </div>
</template>
