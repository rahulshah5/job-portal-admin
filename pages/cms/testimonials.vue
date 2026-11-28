<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Testimonials' })

interface Testimonial { id: number; name: string; role: string | null; company: string | null; quote: string; is_active: boolean; sort_order: number }

const { api } = useApi()
const toast = useToast()
const dialogs = useAdminDialogs()
const { data: rows, error, status, refresh } = await useAsyncData('admin-testimonials', () => api<{ data: Testimonial[] }>('/admin/testimonials').then(r => r.data))

const COLUMNS = [
  { key: 'name', label: 'Person' },
  { key: 'quote', label: 'Quote' },
  { key: 'sort_order', label: 'Order' },
  { key: 'is_active', label: 'Status' },
  { key: 'actions', label: 'Actions' },
]

const open = ref(false)
const editing = ref<Testimonial | null>(null)
const form = reactive({ name: '', role: '', company: '', quote: '', is_active: true, sort_order: 0 })
const errors = ref<Record<string, string[]>>({})
const saving = ref(false)
const err = (k: string) => errors.value[k]?.[0]

function startEdit(t: Testimonial | null) {
  editing.value = t
  errors.value = {}
  Object.assign(form, t ? { name: t.name, role: t.role ?? '', company: t.company ?? '', quote: t.quote, is_active: t.is_active, sort_order: t.sort_order } : { name: '', role: '', company: '', quote: '', is_active: true, sort_order: (rows.value?.length ?? 0) + 1 })
  open.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  const body = { ...form, role: form.role || null, company: form.company || null, sort_order: Number(form.sort_order) }
  try {
    if (editing.value) await api(`/admin/testimonials/${editing.value.id}`, { method: 'PUT', body })
    else await api('/admin/testimonials', { method: 'POST', body })
    toast.add({ title: 'Testimonial saved', color: 'success' })
    open.value = false
    await refresh()
  } catch (e) {
    const apiErr = toApiError(e)
    errors.value = Object.keys(apiErr.errors).length ? apiErr.errors : { quote: [apiErr.message] }
  } finally {
    saving.value = false
  }
}

function remove(t: Testimonial) {
  dialogs.ask({ title: `Delete the testimonial from ${t.name}?`, danger: true, success: 'Testimonial deleted', run: () => api(`/admin/testimonials/${t.id}`, { method: 'DELETE' }), after: () => refresh() })
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h1 class="text-h1">Content</h1>
      <UButton icon="i-lucide-plus" label="New testimonial" @click="startEdit(null)" />
    </div>
    <AdminCmsNav />
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" class="mb-4" />

    <AdminDataTable caption="Testimonials" :columns="COLUMNS" :rows="rows ?? []" :loading="status === 'pending'" empty="No testimonials yet.">
      <template #cell-name="{ row }">
        <p class="font-medium text-highlighted">{{ row.name }}</p>
        <p class="text-[13px] text-muted">{{ [row.role, row.company].filter(Boolean).join(', ') || '—' }}</p>
      </template>
      <template #cell-quote="{ row }"><p class="line-clamp-2 max-w-md">{{ row.quote }}</p></template>
      <template #cell-is_active="{ row }"><UBadge :color="row.is_active ? 'success' : 'neutral'" variant="subtle" :label="row.is_active ? 'Shown' : 'Hidden'" /></template>
      <template #cell-actions="{ row }">
        <div class="flex gap-2">
          <UButton size="sm" color="neutral" variant="outline" label="Edit" :aria-label="`Edit testimonial from ${row.name}`" @click="startEdit(row)" />
          <UButton size="sm" color="error" variant="outline" label="Delete" :aria-label="`Delete testimonial from ${row.name}`" @click="remove(row)" />
        </div>
      </template>
    </AdminDataTable>

    <UModal v-model:open="open" :title="editing ? 'Edit testimonial' : 'New testimonial'">
      <template #body>
        <form id="testimonial-form" class="grid gap-4 sm:grid-cols-2" @submit.prevent="save">
          <UFormField label="Name" :error="err('name')" required><UInput v-model="form.name" maxlength="120" class="w-full" /></UFormField>
          <UFormField label="Role" :error="err('role')"><UInput v-model="form.role" maxlength="120" class="w-full" /></UFormField>
          <UFormField label="Company" :error="err('company')"><UInput v-model="form.company" maxlength="120" class="w-full" /></UFormField>
          <UFormField label="Display order" :error="err('sort_order')"><UInput v-model.number="form.sort_order" type="number" min="0" class="w-full" /></UFormField>
          <UFormField label="Quote" :hint="`${form.quote.length}/1000`" :error="err('quote')" required class="sm:col-span-2"><UTextarea v-model="form.quote" :rows="4" maxlength="1000" class="w-full" /></UFormField>
          <USwitch v-model="form.is_active" label="Show on the site" class="sm:col-span-2" />
        </form>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Cancel" @click="open = false" />
          <UButton type="submit" form="testimonial-form" label="Save testimonial" :loading="saving" />
        </div>
      </template>
    </UModal>
    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
