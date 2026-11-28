<script setup lang="ts">
import DOMPurify from 'dompurify'

const props = defineProps<{ html: string }>()
const clean = computed(() => DOMPurify.sanitize(props.html, { USE_PROFILES: { html: true } }))
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -->
  <div class="prose max-w-none" v-html="clean" />
</template>
