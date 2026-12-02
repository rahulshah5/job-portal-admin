<script setup lang="ts">
/**
 * Confirmation step for every state-changing admin action. The confirm button is always named "Confirm";
 * `run` performs the request — a failure keeps the dialog open and shows the server's message.
 */
const open = defineModel<boolean>('open', { default: false })
const props = withDefaults(defineProps<{
  title: string
  description?: string
  danger?: boolean
  run: () => Promise<unknown>
  success?: string
}>(), { description: undefined, danger: false, success: undefined })
const emit = defineEmits<{ done: [result: unknown] }>()

const toast = useToast()
const busy = ref(false)
const error = ref('')

watch(open, (v) => { if (v) error.value = '' }, { immediate: true })

async function confirm() {
  busy.value = true
  error.value = ''
  try {
    const result = await props.run()
    open.value = false
    if (props.success) toast.add({ title: props.success, color: 'success' })
    emit('done', result)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" :title="title" :description="description ?? 'Please confirm this action.'">
    <template v-if="$slots.default || $slots['error-actions'] || error" #body>
      <slot />
      <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-circle-alert" :description="error" role="alert" :class="{ 'mt-4': $slots.default }" />
      <slot name="error-actions" :error="error" />
    </template>
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="outline" label="Cancel" @click="open = false" />
        <UButton :color="danger ? 'error' : 'primary'" label="Confirm" :loading="busy" @click="confirm" />
      </div>
    </template>
  </UModal>
</template>
