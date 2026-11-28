<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Account security' })
</script>

<template>
  <SecuritySettings />
</template>
