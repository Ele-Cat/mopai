<script setup lang="ts">
import { ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { useToast } from '@/composables/useToast'
const { editor } = defineProps<{ editor: Editor }>()
const notice = useToast()
const linkBox = ref<HTMLDialogElement>()
const link = ref('')
function open() {
  link.value = editor.getAttributes('link').href || ''
  linkBox.value?.showModal()
}
defineExpose({ open })
const chain = () => editor.chain().focus()
function setLink() {
  if (!link.value) chain().extendMarkRange('link').unsetLink().run()
  else if (!/^https?:\/\//i.test(link.value))
    return notice('请输入 http 或 https 链接')
  else if (editor.state.selection.empty && !editor.isActive('link'))
    chain()
      .insertContent({
        type: 'text',
        text: link.value,
        marks: [{ type: 'link', attrs: { href: link.value } }],
      })
      .run()
  else chain().extendMarkRange('link').setLink({ href: link.value }).run()
  linkBox.value?.close()
}
</script>

<template>
  <dialog ref="linkBox">
    <form @submit.prevent="setLink">
      <h3>插入链接</h3>
      <input
        v-model="link"
        class="field w-full"
        placeholder="https://…（清空可移除链接）"
      />
      <div class="row mt-5">
        <button type="button" @click="linkBox?.close()">取消</button
        ><button class="primary">确定</button>
      </div>
    </form>
  </dialog>
</template>
