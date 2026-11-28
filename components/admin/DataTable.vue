<script setup lang="ts" generic="T extends Record<string, any>">
import type { TableMeta } from '~/composables/useDataTable'
import type { Column } from '~/types/admin'

/**
 * Server-paginated admin table. Rows are focusable and open the caller's drawer on click / Enter when
 * `selectable`; buttons inside a row must use `@click.stop`. Wide tables scroll horizontally.
 */
const props = withDefaults(defineProps<{
  columns: Column[]
  rows: T[]
  meta?: TableMeta
  loading?: boolean
  /** Current `sort` query value; a leading "-" means descending. */
  sort?: string
  selectable?: boolean
  caption: string
  empty?: string
  rowKey?: string
}>(), { meta: undefined, loading: false, sort: undefined, selectable: false, empty: 'Nothing to show.', rowKey: 'id' })

const emit = defineEmits<{ select: [row: T]; sort: [key: string]; page: [page: number] }>()

const perPage = computed(() => props.meta && props.meta.last_page > 0 ? Math.max(1, Math.ceil(props.meta.total / props.meta.last_page)) : 20)

function ariaSort(col: Column) {
  if (!col.sortable) return undefined
  if (props.sort === col.key) return 'ascending'
  if (props.sort === `-${col.key}`) return 'descending'
  return 'none'
}
</script>

<template>
  <div class="rounded-lg border border-default bg-default">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[40rem] text-left text-sm">
        <caption class="sr-only">{{ caption }}</caption>
        <thead class="border-b border-default text-[13px] text-muted">
          <tr>
            <th v-for="col in columns" :key="col.key" scope="col" class="px-4 py-2.5 font-medium whitespace-nowrap" :class="col.class" :aria-sort="ariaSort(col)">
              <button
                v-if="col.sortable"
                type="button"
                class="inline-flex min-h-8 items-center gap-1 rounded-md hover:text-highlighted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                @click="emit('sort', col.key)"
              >
                {{ col.label }}
                <UIcon
                  :name="sort === col.key ? 'i-lucide-arrow-up' : sort === `-${col.key}` ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up-down'"
                  class="size-3.5"
                  aria-hidden="true"
                />
              </button>
              <template v-else>{{ col.label }}</template>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-default">
          <tr v-if="loading && !rows.length">
            <td :colspan="columns.length" class="px-4 py-8 text-center text-muted">Loading…</td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columns.length" class="px-4 py-8 text-center text-muted">{{ empty }}</td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row[rowKey]"
            :tabindex="selectable ? 0 : undefined"
            :class="selectable ? 'cursor-pointer hover:bg-elevated/60 focus-visible:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary' : ''"
            @click="selectable && emit('select', row)"
            @keydown.enter.self.prevent="selectable && emit('select', row)"
          >
            <td v-for="col in columns" :key="col.key" class="px-4 py-3 align-top" :class="col.class">
              <slot :name="`cell-${col.key}`" :row="row">{{ row[col.key] ?? '—' }}</slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="meta" class="flex flex-wrap items-center justify-between gap-3 border-t border-default px-4 py-3 text-[13px] text-muted">
      <span>{{ meta.total }} {{ meta.total === 1 ? 'result' : 'results' }}</span>
      <!-- Scrolls on its own below sm: five page buttons plus arrows are wider than a phone, which widened the whole page. -->
      <div v-if="meta.last_page > 1" class="max-w-full overflow-x-auto">
        <UPagination
          :page="meta.current_page"
          :total="meta.total"
          :items-per-page="perPage"
          @update:page="(p: number) => emit('page', p)"
        />
      </div>
    </div>
  </div>
</template>
