import { ref, provide, inject, onScopeDispose, type InjectionKey } from 'vue'
const noticeKey: InjectionKey<(message: string) => void> = Symbol('notice')
export function provideToast() {
  const toast = ref('')
  let timer: number
  function notice(s: string) {
    toast.value = s
    clearTimeout(timer)
    timer = window.setTimeout(() => (toast.value = ''), 3700)
  }
  onScopeDispose(() => clearTimeout(timer))
  provide(noticeKey, notice)
  return { toast, notice }
}
export function useToast() {
  const notice = inject(noticeKey)
  if (!notice) throw new Error('Toast provider missing')
  return notice
}
