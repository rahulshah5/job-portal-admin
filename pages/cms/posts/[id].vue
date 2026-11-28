<script setup lang="ts">
import type { AdminPost } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })

const { api } = useApi()
const route = useRoute()
const isNew = computed(() => route.params.id === 'new')

const { data: post, error } = await useAsyncData(`admin-post-${route.params.id}`,
  () => isNew.value ? Promise.resolve(null) : api<{ post: AdminPost }>(`/admin/blog/posts/${route.params.id}`).then(r => r.post))
useSeoMeta({ title: () => (isNew.value ? 'New post' : post.value?.title ?? 'Edit post') })

async function saved(p: AdminPost) {
  post.value = p
  if (isNew.value) await navigateTo(`/cms/posts/${p.id}`, { replace: true })
}
</script>

<template>
  <div>
    <UButton to="/cms" variant="link" color="neutral" icon="i-lucide-arrow-left" label="All posts" class="mb-2 px-0" />
    <div class="mb-5 flex flex-wrap items-center gap-3">
      <h1 class="text-h1">{{ isNew ? 'New post' : 'Edit post' }}</h1>
      <UBadge v-if="post" :color="statusTone(post.status)" variant="subtle" :label="humanize(post.status)" />
      <UButton v-if="post?.status === 'published'" :to="siteLink(`/blog/${post.slug}`)" target="_blank" variant="link" color="neutral" icon="i-lucide-external-link" label="View on site" />
    </div>
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" />
    <AdminPostEditor v-else :post="post ?? null" @saved="saved" />
  </div>
</template>
