<script setup lang="ts">
const auth = useAuthStore()
const loading = ref(false)

async function logout() {
  loading.value = true
  try {
    await auth.logout()
  } finally {
    loading.value = false
  }
  await navigateTo('/login')
}
</script>

<template>
  <UButton variant="ghost" color="neutral" icon="i-lucide-log-out" label="Log out" :loading="loading" @click="logout" />
</template>
