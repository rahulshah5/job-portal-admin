<script setup lang="ts">
import type { NavItem } from '~/config/navigation'

const auth = useAuthStore()
const props = defineProps<{ title: string; nav: NavItem[] }>()

const open = ref(false)
const isDesktop = useMediaQuery('(min-width: 1024px)')
// Below the lg breakpoint a closed drawer is off-canvas and must not be focusable / exposed to AT.
// The media query is always false during SSR, so only trust it after mount; otherwise desktop clients hydrate
// without the `inert` attribute the server rendered (hydration attribute mismatch).
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const drawerHidden = computed(() => mounted.value && !isDesktop.value && !open.value)

const route = useRoute()
const drawerId = 'dashboard-sidebar'
const aside = ref<HTMLElement | null>(null)
const menuButton = ref<{ $el: HTMLElement } | null>(null)

const rootPath = computed(() => props.nav[0]?.to)
const { siteUrl } = useRuntimeConfig().public

// The root item (/) matches exactly; child items also match their sub-routes.
function isExact(item: NavItem) {
  return route.path === item.to
}
function isActive(item: NavItem) {
  return isExact(item) || (item.to !== rootPath.value && route.path.startsWith(`${item.to}/`))
}

function close() {
  open.value = false
}

watch(open, async (isOpen) => {
  if (isDesktop.value) return
  await nextTick()
  if (isOpen) aside.value?.querySelector<HTMLElement>('a[href]')?.focus()
  else menuButton.value?.$el?.focus()
})

onKeyStroke('Escape', () => {
  if (open.value) close()
})
</script>

<template>
  <div class="min-h-screen bg-elevated/30 lg:grid lg:grid-cols-[16rem_1fr]">
    <!-- The grid column carries the sidebar background/rule so it spans the full page height; the
         aside inside it stays sticky at viewport height on desktop and is the off-canvas drawer below lg. -->
    <div class="lg:border-r lg:border-default lg:bg-default">
    <aside
      :id="drawerId"
      ref="aside"
      class="fixed inset-y-0 left-0 z-40 w-64 -translate-x-full overflow-y-auto border-r border-default bg-default p-4 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:border-r-0"
      :class="{ 'translate-x-0': open }"
      :inert="drawerHidden || undefined"
      :aria-hidden="drawerHidden ? 'true' : undefined"
    >
      <AppLogo class="mb-6" />
      <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{{ title }}</p>
      <nav class="flex flex-col gap-1" aria-label="Sidebar">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-elevated"
          :class="{ 'bg-primary/10 font-medium text-primary': isActive(item) }"
          :aria-current="isExact(item) ? 'page' : undefined"
          @click="close"
        >
          <UIcon :name="item.icon" class="size-4" />
          {{ item.label }}
        </NuxtLink>
      </nav>
    </aside>
    </div>
    <div v-if="open" class="fixed inset-0 z-30 bg-black/40 lg:hidden" @click="close" />
    <div class="flex min-w-0 flex-col">
      <header class="flex h-14 items-center justify-between border-b border-default bg-default px-4">
        <UButton
          ref="menuButton"
          class="lg:hidden"
          icon="i-lucide-menu"
          variant="ghost"
          aria-label="Open menu"
          :aria-expanded="open"
          :aria-controls="drawerId"
          @click="open = true"
        />
        <span class="font-medium">{{ title }}</span>
        <div class="flex items-center gap-2">
          <slot name="actions" />
          <UButton :to="siteUrl" target="_blank" variant="ghost" color="neutral" icon="i-lucide-external-link" label="View site" class="max-sm:hidden" />
          <LogoutButton v-if="auth.isAuthenticated" />
        </div>
      </header>
      <main class="p-4 lg:p-6"><slot /></main>
    </div>
  </div>
</template>
