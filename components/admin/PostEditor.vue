<script setup lang="ts">
import type { AdminPost } from '~/types/admin'

/**
 * Blog post form: TipTap body with https image insertion, category, tags, draft / scheduled / published with a
 * schedule picker, featured image upload (once the post exists), SEO fields with live counters and author.
 */
const props = defineProps<{ post: AdminPost | null }>()
const emit = defineEmits<{ saved: [post: AdminPost] }>()

const { api } = useApi()
const toast = useToast()

const { data: categories } = await useAsyncData('admin-blog-categories', () => api<{ data: Array<{ id: number; name: string }> }>('/admin/blog/categories').then(r => r.data).catch(() => []))
const { data: admins } = await useAsyncData('admin-authors', () => api<{ data: Array<{ id: number; name: string }> }>('/admin/users', { query: { role: 'admin' } }).then(r => r.data).catch(() => []))

/** ISO instant -> value for <input type="datetime-local"> in the viewer's time zone. */
function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const form = reactive({
  title: '', slug: '', excerpt: '', body: '', status: 'draft' as AdminPost['status'], published_at: '',
  category_id: null as number | null, tags: [] as string[], seo_title: '', seo_description: '', author_id: null as number | null,
})
// The featured image is uploaded on its own; keeping its URL apart means an upload never resets unsaved form edits.
const imageUrl = ref<string | null>(null)
watch(() => props.post, (p) => {
  imageUrl.value = p?.featured_image_url ?? null
  Object.assign(form, {
    title: p?.title ?? '', slug: p?.slug ?? '', excerpt: p?.excerpt ?? '', body: p?.body ?? '', status: p?.status ?? 'draft',
    published_at: toLocalInput(p?.published_at ?? null), category_id: p?.category?.id ?? null, tags: [...(p?.tags ?? [])],
    seo_title: p?.seo_title ?? '', seo_description: p?.seo_description ?? '', author_id: p?.author.id ?? null,
  })
}, { immediate: true })

const STATUSES = [{ label: 'Draft', value: 'draft' }, { label: 'Scheduled', value: 'scheduled' }, { label: 'Published', value: 'published' }]
const NONE = 0
const categoryItems = computed(() => [{ label: 'No category', value: NONE }, ...(categories.value ?? []).map(c => ({ label: c.name, value: c.id }))])
const authorItems = computed(() => (admins.value ?? []).map(a => ({ label: a.name, value: a.id })))

const errors = ref<Record<string, string[]>>({})
const formError = ref('')
const saving = ref(false)
const err = (k: string) => errors.value[k]?.[0]

async function save() {
  saving.value = true
  errors.value = {}
  formError.value = ''
  const body = {
    title: form.title,
    slug: form.slug || null,
    excerpt: form.excerpt || null,
    body: form.body,
    status: form.status,
    // The browser's local time is sent as an absolute instant so the server keeps the moment meant.
    published_at: form.published_at ? new Date(form.published_at).toISOString() : null,
    category_id: form.category_id || null,
    tags: form.tags,
    seo_title: form.seo_title || null,
    seo_description: form.seo_description || null,
    author_id: form.author_id,
  }
  try {
    const res = props.post
      ? await api<{ post: AdminPost }>(`/admin/blog/posts/${props.post.id}`, { method: 'PUT', body })
      : await api<{ post: AdminPost }>('/admin/blog/posts', { method: 'POST', body })
    toast.add({ title: props.post ? 'Post saved' : 'Post created', color: 'success' })
    emit('saved', res.post)
  } catch (e) {
    const apiErr = toApiError(e)
    errors.value = apiErr.errors
    formError.value = Object.keys(apiErr.errors).length ? 'Please fix the highlighted fields.' : apiErr.message
  } finally {
    saving.value = false
  }
}

// ---- Featured image ----
const uploading = ref(false)
const imageError = ref('')
async function upload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !props.post) return
  uploading.value = true
  imageError.value = ''
  try {
    const data = new FormData()
    data.append('image', file)
    const res = await api<{ featured_image_url: string | null }>(`/admin/blog/posts/${props.post.id}/image`, { method: 'POST', body: data })
    imageUrl.value = res.featured_image_url
    toast.add({ title: 'Featured image updated', color: 'success' })
  } catch (err) {
    imageError.value = errorMessage(err)
  } finally {
    uploading.value = false;
    (e.target as HTMLInputElement).value = ''
  }
}
</script>

<template>
  <form class="grid gap-5 lg:grid-cols-[1fr_20rem]" @submit.prevent="save">
    <div class="space-y-4">
      <UAlert v-if="formError" color="error" variant="subtle" :description="formError" role="alert" />
      <UFormField label="Title" :error="err('title')" required><UInput v-model="form.title" maxlength="200" class="w-full" /></UFormField>
      <UFormField label="Slug" hint="Leave empty to generate it from the title" :error="err('slug')"><UInput v-model="form.slug" maxlength="200" class="w-full" /></UFormField>
      <UFormField label="Excerpt" :error="err('excerpt')" :hint="`${form.excerpt.length}/500`"><UTextarea v-model="form.excerpt" :rows="2" maxlength="500" class="w-full" /></UFormField>
      <UFormField label="Body" :error="err('body')" required><RichTextEditor v-model="form.body" label="Post body" images /></UFormField>

      <fieldset class="grid gap-4 rounded-lg border border-default p-4">
        <legend class="px-1 text-label">Search engines</legend>
        <UFormField label="SEO title" :hint="`${form.seo_title.length}/70`" :error="err('seo_title')">
          <UInput v-model="form.seo_title" maxlength="70" class="w-full" />
        </UFormField>
        <UFormField label="SEO description" :hint="`${form.seo_description.length}/160`" :error="err('seo_description')">
          <UTextarea v-model="form.seo_description" :rows="2" maxlength="160" class="w-full" />
        </UFormField>
      </fieldset>
    </div>

    <aside class="space-y-4">
      <UFormField label="Status" :error="err('status')"><USelect v-model="form.status" :items="STATUSES" class="w-full" /></UFormField>
      <UFormField
        :label="form.status === 'scheduled' ? 'Publish at' : 'Publish date'"
        :hint="form.status === 'published' ? 'Empty = now' : form.status === 'draft' ? 'Optional' : undefined"
        :required="form.status === 'scheduled'"
        :error="err('published_at')"
      >
        <UInput v-model="form.published_at" type="datetime-local" class="w-full" />
      </UFormField>
      <UFormField label="Category" :error="err('category_id')">
        <USelect :model-value="form.category_id ?? NONE" :items="categoryItems" class="w-full" @update:model-value="(v: number) => (form.category_id = v || null)" />
      </UFormField>
      <UFormField label="Tags" :error="err('tags')"><TagInput v-model="form.tags" :max="10" aria-label="Tags" /></UFormField>
      <UFormField label="Author" :error="err('author_id')">
        <USelect :model-value="form.author_id ?? undefined" :items="authorItems" placeholder="You" class="w-full" @update:model-value="(v: number) => (form.author_id = v)" />
      </UFormField>

      <div class="space-y-2">
        <p class="text-label">Featured image</p>
        <img v-if="imageUrl" :src="imageUrl" alt="" class="aspect-video w-full rounded-lg border border-default object-cover">
        <template v-if="post">
          <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-accented px-4 text-sm font-medium hover:bg-elevated focus-within:outline-2 focus-within:outline-primary">
            <UIcon name="i-lucide-upload" class="size-4" aria-hidden="true" />
            {{ uploading ? 'Uploading…' : imageUrl ? 'Replace image' : 'Upload image' }}
            <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" :disabled="uploading" @change="upload">
          </label>
          <p class="text-caption">JPG, PNG or WebP, up to 4 MB.</p>
          <p v-if="imageError" class="text-[13px] font-medium text-error" role="alert">{{ imageError }}</p>
        </template>
        <p v-else class="text-caption">Save the post first to add a featured image.</p>
      </div>

      <UButton type="submit" block :loading="saving" :label="form.status === 'published' ? 'Save and publish' : form.status === 'scheduled' ? 'Save and schedule' : 'Save draft'" />
    </aside>
  </form>
</template>
