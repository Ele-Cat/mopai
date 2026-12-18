<script setup lang="ts">
import { ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { PanelsTopLeft, Settings2, Power } from 'lucide-vue-next'

const items = [
  { id: 'open', label: '打开墨排', icon: PanelsTopLeft },
  { id: 'settings', label: '偏好设置', icon: Settings2 },
  { id: 'quit', label: '退出墨排', icon: Power },
] as const
const dark = ref(localStorage.getItem('mopai.trayDark') === 'true')
window.addEventListener('storage', (event) => {
  if (event.key === 'mopai.trayDark') dark.value = event.newValue === 'true'
})
function select(action: (typeof items)[number]['id'] | 'dismiss') {
  void invoke('tray_action', { action })
}
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') return select('dismiss')
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const buttons = [...document.querySelectorAll('button')]
  const current = buttons.findIndex((el) => el === document.activeElement)
  const step = event.key === 'ArrowDown' ? 1 : -1
  const index =
    current < 0 ? (step === 1 ? 0 : buttons.length - 1) : current + step
  buttons[(index + buttons.length) % buttons.length].focus()
})
</script>

<template>
  <div class="surface" @mousedown.self="select('dismiss')" @contextmenu.prevent>
    <nav class="app" :class="{ dark }" aria-label="墨排托盘菜单">
      <template v-for="item in items" :key="item.id">
        <hr v-if="item.id === 'quit'" />
        <button @click="select(item.id)">
          <component :is="item.icon" :size="15" :stroke-width="1.8" />
          {{ item.label }}
        </button>
      </template>
    </nav>
  </div>
</template>

<style>
body {
  margin: 0;
  overflow: hidden;
  user-select: none;
}
.surface {
  display: flex;
  justify-content: center;
  padding: 8px 0;
}
nav {
  box-sizing: border-box;
  width: 116px;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--panel);
  box-shadow: 0 2px 7px #102d3229;
}
button {
  display: flex;
  align-items: center;
  width: 100%;
  height: 32px;
  gap: 8px;
  padding: 0 10px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--ink);
  font:
    13px 'Microsoft YaHei UI',
    sans-serif;
  white-space: nowrap;
  cursor: pointer;
}
button svg {
  color: var(--soft);
}
button:is(:hover, :focus-visible) {
  background: var(--selected);
  color: var(--accent);
  outline: none;
}
button:is(:hover, :focus-visible) svg {
  color: inherit;
}
hr {
  margin: 4px 6px;
  border: 0;
  border-top: 1px solid var(--line);
}
</style>
