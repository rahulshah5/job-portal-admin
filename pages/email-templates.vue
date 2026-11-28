<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Email templates' })

interface TemplateRow { key: string; subject: string; is_active: boolean; variables: string[]; updated_at: string | null }

const { api } = useApi()
const route = useRoute()
const router = useRouter()
const { data: templates, error, refresh } = await useAsyncData('admin-email-templates', () => api<{ data: TemplateRow[] }>('/admin/email-templates').then(r => r.data))

const selected = computed(() => (typeof route.query.key === 'string' ? route.query.key : null))
const select = (key: string | null) => router.replace({ query: key ? { key } : {} })
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Email templates</h1>
      <p class="mt-1 text-[15px] text-muted">The emails the platform sends, with their subject and body.</p>
    </div>
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" class="mb-4" />

    <div class="grid gap-5 lg:grid-cols-[18rem_1fr]">
      <nav aria-label="Templates" :class="selected ? 'hidden lg:block' : ''">
        <ul class="divide-y divide-default rounded-lg border border-default bg-default">
          <li v-for="t in templates ?? []" :key="t.key">
            <button
              type="button"
              class="flex min-h-11 w-full flex-col items-start px-3 py-2 text-left hover:bg-elevated"
              :class="selected === t.key ? 'bg-elevated' : ''"
              :aria-current="selected === t.key ? 'true' : undefined"
              @click="select(t.key)"
            >
              <span class="font-mono text-[13px] text-highlighted">{{ t.key }}</span>
              <span class="line-clamp-1 text-[13px] text-muted">{{ t.subject }}</span>
              <UBadge v-if="!t.is_active" size="sm" color="neutral" variant="subtle" label="Inactive" class="mt-1" />
            </button>
          </li>
        </ul>
      </nav>

      <div v-if="selected">
        <UButton class="mb-2 px-0 lg:hidden" variant="link" color="neutral" icon="i-lucide-arrow-left" label="All templates" @click="select(null)" />
        <h2 class="text-h2 mb-4 font-mono">{{ selected }}</h2>
        <AdminEmailTemplateEditor :key="selected" :template-key="selected" @saved="refresh" />
      </div>
      <p v-else class="hidden text-muted lg:block">Choose a template to edit.</p>
    </div>
  </div>
</template>
