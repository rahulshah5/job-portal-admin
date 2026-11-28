<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Pages' })

interface CmsPage { id: number; slug: string; title: string; body?: string; seo_title: string | null; seo_description: string | null; is_published: boolean; is_reserved: boolean; updated_at: string | null }

const { api } = useApi()
const toast = useToast()
const dialogs = useAdminDialogs()
const { data: pages, error, status, refresh } = await useAsyncData('admin-pages', () => api<{ data: CmsPage[] }>('/admin/pages').then(r => r.data))

const COLUMNS = [
  { key: 'title', label: 'Page' },
  { key: 'is_published', label: 'Status' },
  { key: 'updated_at', label: 'Updated' },
  { key: 'actions', label: 'Actions' },
]

const open = ref(false)
const editing = ref<CmsPage | null>(null)
const form = reactive({ slug: '', title: '', body: '', seo_title: '', seo_description: '', is_published: true })
const errors = ref<Record<string, string[]>>({})
const formError = ref('')
const saving = ref(false)
const err = (k: string) => errors.value[k]?.[0]

async function startEdit(p: CmsPage | null) {
  errors.value = {}
  formError.value = ''
  editing.value = p
  if (p) {
    const full = await api<{ page: CmsPage }>(`/admin/pages/${p.id}`).then(r => r.page).catch((e) => { toast.add({ title: errorMessage(e), color: 'error' }); return null })
    if (!full) return
    Object.assign(form, { slug: full.slug, title: full.title, body: full.body ?? '', seo_title: full.seo_title ?? '', seo_description: full.seo_description ?? '', is_published: full.is_published })
  } else {
    Object.assign(form, { slug: '', title: '', body: '', seo_title: '', seo_description: '', is_published: true })
  }
  open.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  formError.value = ''
  const body = { ...form, seo_title: form.seo_title || null, seo_description: form.seo_description || null }
  try {
    if (editing.value) await api(`/admin/pages/${editing.value.id}`, { method: 'PUT', body })
    else await api('/admin/pages', { method: 'POST', body })
    toast.add({ title: 'Page saved', color: 'success' })
    open.value = false
    await refresh()
  } catch (e) {
    const apiErr = toApiError(e)
    errors.value = apiErr.errors
    formError.value = Object.keys(apiErr.errors).length ? '' : apiErr.message
  } finally {
    saving.value = false
  }
}

function remove(p: CmsPage) {
  dialogs.ask({ title: `Delete "${p.title}"?`, danger: true, success: 'Page deleted', run: () => api(`/admin/pages/${p.id}`, { method: 'DELETE' }), after: () => refresh() })
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h1 class="text-h1">Content</h1>
      <UButton icon="i-lucide-plus" label="New page" @click="startEdit(null)" />
    </div>
    <AdminCmsNav />
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" class="mb-4" />

    <AdminDataTable caption="Pages" :columns="COLUMNS" :rows="pages ?? []" :loading="status === 'pending'" empty="No pages yet.">
      <template #cell-title="{ row }">
        <p class="font-medium text-highlighted">{{ row.title }}</p>
        <code class="font-mono text-[13px] text-muted">/pages/{{ row.slug }}</code>
      </template>
      <template #cell-is_published="{ row }"><UBadge :color="row.is_published ? 'success' : 'neutral'" variant="subtle" :label="row.is_published ? 'Published' : 'Hidden'" /></template>
      <template #cell-updated_at="{ row }">{{ dateTime(row.updated_at) }}</template>
      <template #cell-actions="{ row }">
        <div class="flex gap-2">
          <UButton size="sm" color="neutral" variant="outline" label="Edit" :aria-label="`Edit ${row.title}`" @click="startEdit(row)" />
          <UButton v-if="!row.is_reserved" size="sm" color="error" variant="outline" label="Delete" :aria-label="`Delete ${row.title}`" @click="remove(row)" />
        </div>
      </template>
    </AdminDataTable>

    <UModal v-model:open="open" :title="editing ? `Edit ${editing.title}` : 'New page'" :description="editing?.is_reserved ? 'The site links to this page, so its address cannot change.' : 'Pages are shown at /pages/<slug>.'" :ui="{ content: 'sm:max-w-3xl' }">
      <template #body>
        <form id="page-form" class="grid gap-4" @submit.prevent="save">
          <UAlert v-if="formError" color="error" variant="subtle" :description="formError" />
          <UFormField label="Title" :error="err('title')" required><UInput v-model="form.title" maxlength="200" class="w-full" /></UFormField>
          <UFormField label="Slug" :error="err('slug')" required><UInput v-model="form.slug" maxlength="120" :disabled="editing?.is_reserved" class="w-full" /></UFormField>
          <UFormField label="Body" :error="err('body')" required><RichTextEditor v-model="form.body" label="Page body" /></UFormField>
          <UFormField label="SEO title" :hint="`${form.seo_title.length}/70`" :error="err('seo_title')"><UInput v-model="form.seo_title" maxlength="70" class="w-full" /></UFormField>
          <UFormField label="SEO description" :hint="`${form.seo_description.length}/160`" :error="err('seo_description')"><UTextarea v-model="form.seo_description" :rows="2" maxlength="160" class="w-full" /></UFormField>
          <USwitch v-model="form.is_published" label="Published" />
        </form>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Cancel" @click="open = false" />
          <UButton type="submit" form="page-form" label="Save page" :loading="saving" />
        </div>
      </template>
    </UModal>
    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
