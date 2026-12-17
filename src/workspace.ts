import '@/styles/index.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { useSettingsStore } from '@/stores/settings'

export function mountWorkspace(saved: unknown) {
  const pinia = createPinia()
  const app = createApp(App).use(pinia)
  useSettingsStore(pinia).init(saved)
  app.mount('#app')
}
