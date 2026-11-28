<script setup lang="ts">
/** Section links shared by the content-management screens. */
const route = useRoute()
const LINKS = [
  { label: 'Blog posts', to: '/cms' },
  { label: 'Pages', to: '/cms/pages' },
  { label: 'Testimonials', to: '/cms/testimonials' },
  { label: 'Company reviews', to: '/cms/reviews' },
  { label: 'Newsletter', to: '/cms/newsletter' },
]
const active = (to: string) => to === '/cms' ? route.path === to || route.path.startsWith('/cms/posts') : route.path.startsWith(to)
</script>

<template>
  <nav aria-label="Content sections" class="mb-5 overflow-x-auto border-b border-default">
    <ul class="flex min-w-max gap-1">
      <li v-for="l in LINKS" :key="l.to">
        <NuxtLink
          :to="l.to"
          class="inline-flex min-h-11 items-center border-b-2 px-3 text-sm"
          :class="active(l.to) ? 'border-primary font-medium text-highlighted' : 'border-transparent text-muted hover:text-highlighted'"
          :aria-current="active(l.to) ? 'page' : undefined"
        >{{ l.label }}</NuxtLink>
      </li>
    </ul>
  </nav>
</template>
