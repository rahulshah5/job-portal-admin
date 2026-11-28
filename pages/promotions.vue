<script setup lang="ts">
import { PROMOTION_TYPE_LABELS, type PromotionPackage } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Promotion packages' })

const { api } = useApi()
const toast = useToast()
const { data: packages, error, status, refresh } = await useAsyncData('admin-promotion-packages', () => api<{ data: PromotionPackage[] }>('/admin/promotion-packages').then(r => r.data))

const TYPES = Object.entries(PROMOTION_TYPE_LABELS).map(([value, label]) => ({ value, label }))
const COLUMNS = [
  { key: 'name', label: 'Package' },
  { key: 'type', label: 'Type' },
  { key: 'price_amount', label: 'Price' },
  { key: 'duration_days', label: 'Duration' },
  { key: 'is_active', label: 'Status' },
  { key: 'actions', label: 'Actions' },
]

const open = ref(false)
const editing = ref<PromotionPackage | null>(null)
const form = reactive({ type: 'featured', name: '', price: '', duration_days: 7, is_active: true })
const errors = ref<Record<string, string[]>>({})
const formError = ref('')
const saving = ref(false)

function startCreate() {
  editing.value = null
  Object.assign(form, { type: 'featured', name: '', price: '', duration_days: 7, is_active: true })
  errors.value = {}
  formError.value = ''
  open.value = true
}
function startEdit(p: PromotionPackage) {
  editing.value = p
  Object.assign(form, { type: p.type, name: p.name, price: String(fromMinor(p.price_amount)), duration_days: p.duration_days, is_active: p.is_active })
  errors.value = {}
  formError.value = ''
  open.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  formError.value = ''
  const body = { name: form.name, price_amount: toMinor(form.price || 0), duration_days: Number(form.duration_days), ...(editing.value ? { is_active: form.is_active } : { type: form.type }) }
  try {
    if (editing.value) await api(`/admin/promotion-packages/${editing.value.id}`, { method: 'PUT', body })
    else await api('/admin/promotion-packages', { method: 'POST', body })
    toast.add({ title: editing.value ? 'Package updated' : 'Package created', color: 'success' })
    open.value = false
    await refresh()
  } catch (e) {
    const err = toApiError(e)
    errors.value = err.errors
    formError.value = Object.keys(err.errors).length ? '' : err.message
  } finally {
    saving.value = false
  }
}
const err = (k: string) => errors.value[k]?.[0]
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-h1">Promotion packages</h1>
        <p class="mt-1 text-[15px] text-muted">Paid job promotions employers can buy per job.</p>
      </div>
      <UButton icon="i-lucide-plus" label="Add package" @click="startCreate" />
    </div>
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" class="mb-4" />

    <AdminDataTable caption="Promotion packages" :columns="COLUMNS" :rows="packages ?? []" :loading="status === 'pending'" empty="No packages yet.">
      <template #cell-name="{ row }"><span class="font-medium text-highlighted">{{ row.name }}</span></template>
      <template #cell-type="{ row }">{{ PROMOTION_TYPE_LABELS[row.type] ?? humanize(row.type) }}</template>
      <template #cell-price_amount="{ row }">{{ formatMoney(row.price_amount, row.currency) }}</template>
      <template #cell-duration_days="{ row }">{{ row.duration_days }} days</template>
      <template #cell-is_active="{ row }"><UBadge :color="row.is_active ? 'success' : 'neutral'" variant="subtle" :label="row.is_active ? 'On sale' : 'Hidden'" /></template>
      <template #cell-actions="{ row }"><UButton size="sm" color="neutral" variant="outline" label="Edit" :aria-label="`Edit ${row.name}`" @click="startEdit(row)" /></template>
    </AdminDataTable>

    <UModal v-model:open="open" :title="editing ? `Edit ${editing.name}` : 'Add package'" description="Prices are entered in rupees. The type cannot change after creation.">
      <template #body>
        <form id="package-form" class="grid gap-4" @submit.prevent="save">
          <UAlert v-if="formError" color="error" variant="subtle" :description="formError" />
          <UFormField label="Type" :error="err('type')">
            <USelect v-model="form.type" :items="TYPES" :disabled="!!editing" class="w-full" />
          </UFormField>
          <UFormField label="Name" :error="err('name')"><UInput v-model="form.name" required maxlength="100" class="w-full" /></UFormField>
          <UFormField label="Price (NPR)" :error="err('price_amount')"><UInput v-model="form.price" type="number" min="0.01" step="0.01" required class="w-full" /></UFormField>
          <UFormField label="Duration (days)" :error="err('duration_days')"><UInput v-model.number="form.duration_days" type="number" min="1" max="365" class="w-full" /></UFormField>
          <USwitch v-if="editing" v-model="form.is_active" label="On sale" />
        </form>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Cancel" @click="open = false" />
          <UButton type="submit" form="package-form" :label="editing ? 'Save package' : 'Create package'" :loading="saving" />
        </div>
      </template>
    </UModal>
  </div>
</template>
