<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Taxonomy' })

interface Term { id: number; name: string; slug: string; is_active?: boolean; sort_order?: number; icon?: string | null }

const { api } = useApi()
const route = useRoute()
const toast = useToast()
const dialogs = useAdminDialogs()

const TABS = [
  { label: 'Categories', value: 'categories' },
  { label: 'Industries', value: 'industries' },
  { label: 'Skills', value: 'skills' },
]
const kind = computed(() => (['categories', 'industries', 'skills'].includes(route.query.tab as string) ? route.query.tab as string : 'categories'))
const endpoint = computed(() => `/admin/${kind.value}`)
const table = useDataTable<Term>(endpoint)
const tab = computed({ get: () => kind.value, set: (v: string) => { table.setFilter({ tab: v, q: undefined }) } })
const isCategory = computed(() => kind.value === 'categories')
const singular = computed(() => ({ categories: 'category', industries: 'industry', skills: 'skill' } as Record<string, string>)[kind.value]!)

const COLUMNS = computed(() => [
  { key: 'name', label: 'Name' },
  { key: 'slug', label: 'Slug' },
  ...(isCategory.value ? [{ key: 'sort_order', label: 'Order' }, { key: 'is_active', label: 'Active' }] : []),
  { key: 'actions', label: 'Actions' },
])

// ---- Create ----
const newName = ref('')
const createError = ref('')
async function create() {
  createError.value = ''
  try {
    await api(endpoint.value, { method: 'POST', body: { name: newName.value } })
    toast.add({ title: `${humanize(singular.value)} added`, color: 'success' })
    newName.value = ''
    await table.refresh()
  } catch (e) {
    createError.value = errorMessage(e)
  }
}

// ---- Inline edit ----
const editing = ref<number | null>(null)
const draft = reactive({ name: '', slug: '', sort_order: 0 })
const editError = ref('')
function startEdit(t: Term) {
  editing.value = t.id
  Object.assign(draft, { name: t.name, slug: t.slug, sort_order: t.sort_order ?? 0 })
  editError.value = ''
}
async function saveEdit(t: Term) {
  editError.value = ''
  try {
    await api(`${endpoint.value}/${t.id}`, { method: 'PUT', body: { name: draft.name, slug: draft.slug || null, ...(isCategory.value ? { sort_order: Number(draft.sort_order) } : {}) } })
    editing.value = null
    toast.add({ title: 'Saved', color: 'success' })
    await table.refresh()
  } catch (e) {
    editError.value = errorMessage(e)
  }
}

function toggleActive(t: Term) {
  dialogs.ask({
    title: t.is_active ? `Hide "${t.name}" from new jobs and filters?` : `Show "${t.name}" again?`,
    success: t.is_active ? 'Category deactivated' : 'Category activated',
    run: () => api(`${endpoint.value}/${t.id}`, { method: 'PUT', body: { is_active: !t.is_active } }),
    after: () => table.refresh(),
  })
}

function remove(t: Term) {
  dialogs.ask({
    title: `Delete "${t.name}"?`,
    description: isCategory.value || kind.value === 'industries' ? 'Items that are in use cannot be deleted; deactivate them instead.' : 'The skill is removed from the list.',
    danger: true,
    success: 'Deleted',
    run: () => api(`${endpoint.value}/${t.id}`, { method: 'DELETE' }),
    after: () => table.refresh(),
  })
}

// ---- Skill merge ----
const mergeFrom = ref<Term | null>(null)
const mergeOpen = ref(false)
const mergeInto = ref<number | undefined>(undefined)
const mergeSearch = ref('')
const { data: mergeOptions } = useAsyncData('admin-skill-merge-options',
  () => mergeOpen.value ? api<{ data: Term[] }>('/admin/skills', { query: { q: mergeSearch.value || undefined } }).then(r => r.data) : Promise.resolve([] as Term[]),
  { watch: [mergeOpen, refDebounced(mergeSearch, 300)] })
const mergeItems = computed(() => (mergeOptions.value ?? []).filter(s => s.id !== mergeFrom.value?.id).map(s => ({ label: s.name, value: s.id })))

function startMerge(t: Term) {
  mergeFrom.value = t
  mergeInto.value = undefined
  mergeSearch.value = ''
  mergeOpen.value = true
}
function confirmMerge() {
  const from = mergeFrom.value!
  const into = mergeItems.value.find(i => i.value === mergeInto.value)
  if (!into) return
  mergeOpen.value = false
  dialogs.ask({
    title: `Merge "${from.name}" into "${into.label}"?`,
    description: `Every job and candidate with "${from.name}" gets "${into.label}" instead, and "${from.name}" is deleted. This cannot be undone.`,
    danger: true,
    success: 'Skills merged',
    run: () => api('/admin/skills/merge', { method: 'POST', body: { from_id: from.id, into_id: into.value } }),
    after: () => table.refresh(),
  })
}
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Taxonomy</h1>
      <p class="mt-1 text-[15px] text-muted">Categories, industries and skills used across jobs and profiles.</p>
    </div>

    <div class="mb-4 overflow-x-auto">
      <UTabs v-model="tab" :items="TABS" :content="false" size="sm" class="min-w-max" />
    </div>

    <div class="mb-4 flex flex-wrap items-end gap-3">
      <AdminFilterBar :key="kind" :fields="[{ key: 'q', label: 'Search', type: 'search', placeholder: 'Name' }]" :values="route.query" class="mb-0" @change="table.setFilter" />
      <form class="flex flex-wrap items-end gap-2" @submit.prevent="create">
        <UFormField :label="`New ${singular}`" :error="createError || undefined">
          <UInput v-model="newName" required maxlength="255" class="w-64" />
        </UFormField>
        <UButton type="submit" :label="`Add ${singular}`" icon="i-lucide-plus" />
      </form>
    </div>
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />
    <UAlert v-if="editError" color="error" variant="subtle" :description="editError" class="mb-4" role="alert" />

    <AdminDataTable
      :caption="humanize(kind)"
      :columns="COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      @page="table.setPage"
    >
      <template #cell-name="{ row }">
        <UInput v-if="editing === row.id" v-model="draft.name" aria-label="Name" class="w-full min-w-40" />
        <span v-else class="font-medium text-highlighted">{{ row.name }}</span>
      </template>
      <template #cell-slug="{ row }">
        <UInput v-if="editing === row.id" v-model="draft.slug" aria-label="Slug" class="w-full min-w-40" />
        <code v-else class="font-mono text-[13px] text-muted">{{ row.slug }}</code>
      </template>
      <template #cell-sort_order="{ row }">
        <UInput v-if="editing === row.id" v-model.number="draft.sort_order" type="number" min="0" aria-label="Order" class="w-24" />
        <span v-else>{{ row.sort_order }}</span>
      </template>
      <template #cell-is_active="{ row }">
        <USwitch :model-value="!!row.is_active" :aria-label="`${row.name} active`" @update:model-value="toggleActive(row)" />
      </template>
      <template #cell-actions="{ row }">
        <div class="flex flex-wrap gap-2">
          <template v-if="editing === row.id">
            <UButton size="sm" label="Save" @click="saveEdit(row)" />
            <UButton size="sm" color="neutral" variant="outline" label="Cancel" @click="editing = null" />
          </template>
          <template v-else>
            <UButton size="sm" color="neutral" variant="outline" label="Edit" :aria-label="`Edit ${row.name}`" @click="startEdit(row)" />
            <UButton v-if="kind === 'skills'" size="sm" color="neutral" variant="outline" label="Merge" :aria-label="`Merge ${row.name}`" @click="startMerge(row)" />
            <UButton size="sm" color="error" variant="outline" label="Delete" :aria-label="`Delete ${row.name}`" @click="remove(row)" />
          </template>
        </div>
      </template>
    </AdminDataTable>

    <UModal v-model:open="mergeOpen" :title="`Merge ${mergeFrom?.name ?? 'skill'}`" description="Pick the skill to keep.">
      <template #body>
        <div class="space-y-3">
          <UFormField label="Find a skill"><UInput v-model="mergeSearch" icon="i-lucide-search" class="w-full" /></UFormField>
          <URadioGroup v-if="mergeItems.length" v-model="mergeInto" legend="Merge into" :items="mergeItems" class="max-h-64 overflow-y-auto" />
          <p v-else class="text-sm text-muted">No other skills match.</p>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Cancel" @click="mergeOpen = false" />
          <UButton label="Continue" :disabled="!mergeInto" @click="confirmMerge" />
        </div>
      </template>
    </UModal>

    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
