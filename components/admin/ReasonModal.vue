<script setup lang="ts">
/**
 * Confirmation that collects the reason / note / number the API requires (suspend, reject, request changes,
 * refund, feature days…). The confirm button is named "Confirm"; server validation errors show under the field.
 */
const open = defineModel<boolean>('open', { default: false })
const props = withDefaults(defineProps<{
  title: string
  description?: string
  label: string
  required?: boolean
  type?: 'textarea' | 'number'
  min?: number
  max?: number
  initial?: string
  maxlength?: number
  danger?: boolean
  run: (value: string) => Promise<unknown>
  success?: string
}>(), { description: undefined, required: true, type: 'textarea', min: undefined, max: undefined, initial: '', maxlength: 1000, danger: false, success: undefined })
const emit = defineEmits<{ done: [result: unknown] }>()

const toast = useToast()
const value = ref('')
const busy = ref(false)
const error = ref('')

watch(open, (v) => {
  if (v) {
    value.value = props.initial
    error.value = ''
  }
}, { immediate: true })

async function confirm() {
  if (props.required && !value.value.trim()) {
    error.value = `${props.label} is required.`
    return
  }
  busy.value = true
  error.value = ''
  try {
    const result = await props.run(value.value.trim())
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
  <UModal v-model:open="open" :title="title" :description="description ?? 'This is recorded in the audit log.'">
    <template #body>
      <form id="reason-form" @submit.prevent="confirm">
        <UFormField :label="label" :required="required" :error="error || undefined">
          <UTextarea v-if="type === 'textarea'" v-model="value" :rows="4" :maxlength="maxlength" autoresize class="w-full" />
          <UInput v-else v-model="value" type="number" :min="min" :max="max" class="w-full" />
        </UFormField>
      </form>
    </template>
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="outline" label="Cancel" @click="open = false" />
        <UButton type="submit" form="reason-form" :color="danger ? 'error' : 'primary'" label="Confirm" :loading="busy" />
      </div>
    </template>
  </UModal>
</template>
