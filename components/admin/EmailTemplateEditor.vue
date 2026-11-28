<script setup lang="ts">
/**
 * Edits one email template: subject, HTML body (source by default; the visual editor simplifies markup),
 * optional plain-text body, variable chips that insert {{ name }} at the cursor, a server-rendered preview
 * of the unsaved draft and "Send test to me" (sends the saved version).
 */
interface EmailTemplate { key: string; subject: string; is_active: boolean; variables: string[]; body_html?: string; body_text?: string | null; updated_at: string | null }

const props = defineProps<{ templateKey: string }>()
const emit = defineEmits<{ saved: [] }>()

const { api } = useApi()
const toast = useToast()
const dialogs = useAdminDialogs()

const { data: template, error, refresh } = await useAsyncData(`admin-email-template-${props.templateKey}`,
  () => api<{ template: EmailTemplate }>(`/admin/email-templates/${props.templateKey}`).then(r => r.template))

const form = reactive({ subject: '', body_html: '', body_text: '', is_active: true })
watch(template, (t) => {
  if (t) Object.assign(form, { subject: t.subject, body_html: t.body_html ?? '', body_text: t.body_text ?? '', is_active: t.is_active })
}, { immediate: true })

const mode = ref<'source' | 'visual'>('source')
const subjectEl = ref<{ inputRef?: HTMLInputElement } | null>(null)
const htmlEl = ref<{ textareaRef?: HTMLTextAreaElement } | null>(null)
const textEl = ref<{ textareaRef?: HTMLTextAreaElement } | null>(null)
const lastField = ref<'subject' | 'body_html' | 'body_text'>('body_html')

/** Inserts `{{ name }}` at the caret of the last focused field (or appends in the visual editor). */
function insertVariable(name: string) {
  const token = `{{ ${name} }}`
  const field = mode.value === 'visual' && lastField.value === 'body_html' ? null : lastField.value
  if (!field) {
    form.body_html += token
    return
  }
  const el = field === 'subject' ? subjectEl.value?.inputRef : field === 'body_html' ? htmlEl.value?.textareaRef : textEl.value?.textareaRef
  const value = form[field]
  const start = el?.selectionStart ?? value.length
  const end = el?.selectionEnd ?? value.length
  form[field] = value.slice(0, start) + token + value.slice(end)
  nextTick(() => {
    el?.focus()
    el?.setSelectionRange(start + token.length, start + token.length)
  })
}

const errors = ref<Record<string, string[]>>({})
const formError = ref('')
const saving = ref(false)
const err = (k: string) => errors.value[k]?.[0]

function fail(e: unknown) {
  const apiErr = toApiError(e)
  errors.value = apiErr.errors
  formError.value = Object.keys(apiErr.errors).length ? '' : apiErr.message
}

async function save() {
  saving.value = true
  errors.value = {}
  formError.value = ''
  try {
    await api(`/admin/email-templates/${props.templateKey}`, { method: 'PUT', body: { ...form, body_text: form.body_text || null } })
    toast.add({ title: 'Template saved', color: 'success' })
    await refresh()
    emit('saved')
  } catch (e) {
    fail(e)
  } finally {
    saving.value = false
  }
}

const preview = ref<{ subject: string; html: string; text: string | null } | null>(null)
const previewing = ref(false)
async function runPreview() {
  previewing.value = true
  errors.value = {}
  formError.value = ''
  try {
    preview.value = await api(`/admin/email-templates/${props.templateKey}/preview`, { method: 'POST', body: { subject: form.subject, body_html: form.body_html, body_text: form.body_text || null } })
  } catch (e) {
    fail(e)
  } finally {
    previewing.value = false
  }
}

const auth = useAuthStore()
function sendTest() {
  dialogs.ask({
    title: 'Send a test email to yourself?',
    description: `The saved version is sent to ${auth.user?.email ?? 'your address'} with sample data. Save first to test your latest changes.`,
    success: 'Test email queued',
    run: () => api(`/admin/email-templates/${props.templateKey}/test`, { method: 'POST' }),
  })
}
</script>

<template>
  <div>
    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" />
    <form v-else-if="template" class="space-y-4" @submit.prevent="save">
      <UAlert v-if="formError" color="error" variant="subtle" :description="formError" role="alert" />

      <div>
        <p class="text-label mb-1.5">Variables</p>
        <p class="text-caption mb-2">Click to insert at the cursor. Only these placeholders are accepted.</p>
        <div class="flex flex-wrap gap-1.5">
          <UButton
            v-for="v in template.variables"
            :key="v"
            size="sm"
            color="neutral"
            variant="soft"
            class="font-mono"
            :label="`{{ ${v} }}`"
            :aria-label="`Insert ${v}`"
            @click="insertVariable(v)"
          />
        </div>
      </div>

      <UFormField label="Subject" :error="err('subject')" required>
        <UInput ref="subjectEl" v-model="form.subject" maxlength="200" class="w-full" @focus="lastField = 'subject'" />
      </UFormField>

      <UFormField label="HTML body" :error="err('body_html')" required>
        <template #hint>
          <div class="flex gap-1" role="group" aria-label="Editor mode">
            <UButton size="xs" :variant="mode === 'source' ? 'soft' : 'ghost'" color="neutral" label="Source" :aria-pressed="mode === 'source'" @click="mode = 'source'" />
            <UButton size="xs" :variant="mode === 'visual' ? 'soft' : 'ghost'" color="neutral" label="Visual" :aria-pressed="mode === 'visual'" @click="mode = 'visual'" />
          </div>
        </template>
        <UTextarea v-if="mode === 'source'" ref="htmlEl" v-model="form.body_html" :rows="14" class="w-full font-mono text-[13px]" @focus="lastField = 'body_html'" />
        <template v-else>
          <UAlert color="warning" variant="subtle" class="mb-2" description="The visual editor keeps only basic formatting; tables, styles and attributes such as links built from variables can be lost. Use Source for layout changes." />
          <RichTextEditor v-model="form.body_html" label="HTML body" />
        </template>
      </UFormField>

      <UFormField label="Plain-text body" hint="Optional" :error="err('body_text')">
        <UTextarea ref="textEl" v-model="form.body_text" :rows="6" class="w-full font-mono text-[13px]" @focus="lastField = 'body_text'" />
      </UFormField>

      <USwitch v-model="form.is_active" label="Active" description="Inactive templates are not sent." />

      <div class="flex flex-wrap gap-2">
        <UButton type="submit" label="Save template" :loading="saving" />
        <UButton color="neutral" variant="outline" icon="i-lucide-eye" label="Preview" :loading="previewing" @click="runPreview" />
        <UButton color="neutral" variant="outline" icon="i-lucide-send" label="Send test to me" @click="sendTest" />
      </div>

      <section v-if="preview" aria-labelledby="preview-heading" class="rounded-lg border border-default">
        <div class="border-b border-default p-3">
          <h3 id="preview-heading" class="text-h3">Preview</h3>
          <p class="text-sm"><span class="text-muted">Subject:</span> {{ preview.subject }}</p>
        </div>
        <!-- Rendered by the server from sanitised HTML; sandboxed with no scripts or same-origin access. -->
        <iframe :srcdoc="preview.html" sandbox="" title="Email preview" class="h-[28rem] w-full bg-white" />
      </section>
    </form>
    <p v-else class="text-muted">Loading…</p>
    <AdminActionDialogs :state="dialogs" />
  </div>
</template>
