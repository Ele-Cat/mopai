<script setup lang="ts">
import { ref, watch } from 'vue'
import WorkspaceView from '@/views/workspace/WorkspaceView.vue'
import AppFeedback from '@/components/common/AppFeedback.vue'
import { desktop } from '@/services/desktop'
import { useTheme } from '@/composables/useTheme'
import { provideToast } from '@/composables/useToast'
import { useSettingsStore } from '@/stores/settings'
const store = useSettingsStore()
const { dark } = useTheme()
if (desktop) {
  watch(
    dark,
    (active) => localStorage.setItem('mopai.trayDark', String(active)),
    {
      immediate: true,
    },
  )
}
const { toast, notice } = provideToast()
const busy = ref('')
watch(
  () => store.error,
  (e) => {
    if (e) notice(e)
  },
  { immediate: true },
)
</script>

<template>
  <div class="app" :class="{ dark }">
    <WorkspaceView v-model:busy="busy" />
    <AppFeedback :toast="toast" :busy="busy" />
  </div>
</template>
