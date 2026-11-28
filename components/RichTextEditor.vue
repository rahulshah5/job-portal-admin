<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'
import type { EditorToolbarItem } from '@nuxt/ui'

/**
 * Nuxt UI's UEditor (TipTap StarterKit) limited to paragraphs, bold/italic/underline, headings 2–3,
 * bullet/ordered lists, blockquote and https links. Emits HTML; the server sanitises what it stores.
 */
const model = defineModel<string | null>({ default: '' })
/** `images` adds an "Insert image" button that embeds an https image by URL (blog posts). */
const props = defineProps<{ label: string; placeholder?: string; disabled?: boolean; images?: boolean }>()

const HTTPS = /^https:\/\/[^\s]+$/i

const starterKit = {
  heading: { levels: [2, 3] as Array<2 | 3> },
  code: false as const,
  codeBlock: false as const,
  strike: false as const,
  horizontalRule: false as const,
  link: {
    openOnClick: false,
    autolink: true,
    defaultProtocol: 'https',
    protocols: ['https'],
    isAllowedUri: (url: string) => HTTPS.test(url),
  },
}

const handlers = {
  // UEditor's default link handler accepts any URL; only https links are allowed here.
  link: {
    canExecute: (editor: Editor) => editor.can().setLink({ href: 'https://example.com' }) || editor.can().unsetLink(),
    execute: (editor: Editor) => {
      if (editor.isActive('link')) return editor.chain().focus().unsetLink()
      const href = window.prompt('Link URL (https://…)')?.trim()
      if (!href) return editor.chain()
      if (!HTTPS.test(href)) {
        window.alert('Only https:// links are allowed.')
        return editor.chain()
      }
      return editor.chain().focus().extendMarkRange('link').setLink({ href })
    },
    isActive: (editor: Editor) => editor.isActive('link'),
    isDisabled: (editor: Editor) => editor.state.selection.empty && !editor.isActive('link'),
  },
  // Images are embedded by https URL only (the server's sanitiser drops anything else).
  image: {
    canExecute: (editor: Editor) => props.images === true && editor.isEditable,
    execute: (editor: Editor) => {
      const src = window.prompt('Image URL (https://…)')?.trim()
      if (!src) return editor.chain()
      if (!HTTPS.test(src)) {
        window.alert('Only https:// images are allowed.')
        return editor.chain()
      }
      return editor.chain().focus().setImage({ src })
    },
    isActive: (editor: Editor) => editor.isActive('image'),
    isDisabled: () => props.images !== true,
  },
}

const items: EditorToolbarItem[][] = [
  [
    { kind: 'mark', mark: 'bold', icon: 'i-lucide-bold', 'aria-label': 'Bold' },
    { kind: 'mark', mark: 'italic', icon: 'i-lucide-italic', 'aria-label': 'Italic' },
    { kind: 'mark', mark: 'underline', icon: 'i-lucide-underline', 'aria-label': 'Underline' },
  ],
  [
    { kind: 'heading', level: 2, icon: 'i-lucide-heading-2', 'aria-label': 'Heading 2' },
    { kind: 'heading', level: 3, icon: 'i-lucide-heading-3', 'aria-label': 'Heading 3' },
  ],
  [
    { kind: 'bulletList', icon: 'i-lucide-list', 'aria-label': 'Bullet list' },
    { kind: 'orderedList', icon: 'i-lucide-list-ordered', 'aria-label': 'Numbered list' },
    { kind: 'blockquote', icon: 'i-lucide-text-quote', 'aria-label': 'Quote' },
    { kind: 'link', icon: 'i-lucide-link', 'aria-label': 'Link' },
  ],
  ...(props.images ? [[{ kind: 'image', icon: 'i-lucide-image', 'aria-label': 'Insert image' }]] : []),
] as EditorToolbarItem[][]

// TipTap emits "<p></p>" for an empty document; store null so required-field checks behave.
const value = computed({
  get: () => model.value ?? '',
  set: (v: string) => { model.value = v === '<p></p>' ? '' : v },
})
</script>

<template>
  <div role="group" :aria-label="props.label" class="rounded-md border border-default" :class="{ 'pointer-events-none opacity-60': disabled }">
    <ClientOnly>
      <UEditor
        v-slot="{ editor }"
        v-model="value"
        content-type="html"
        :starter-kit="starterKit"
        :image="images ? {} : false"
        :mention="false"
        :handlers="handlers"
        :editable="!disabled"
        :placeholder="placeholder"
        class="min-h-40 w-full"
        :ui="{ base: 'min-h-40 px-3 py-2 sm:px-3' }"
      >
        <UEditorToolbar :editor="editor" :items="items" class="overflow-x-auto border-b border-default px-1 py-1" />
      </UEditor>
      <template #fallback>
        <div class="min-h-40 px-3 py-2 text-sm text-muted">Loading editor…</div>
      </template>
    </ClientOnly>
  </div>
</template>
