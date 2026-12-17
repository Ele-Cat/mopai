<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { theme } from '@/config/styles'
import { background } from '../blocks/base'
const store = useSettingsStore(),
  s = computed(() => store.cfg.wechat)
const textures = theme.shape.texture.unwrap().options
</script>
<template>
  <div class="row">
    <strong>背景颜色</strong
    ><label>底色 <input type="color" v-model="s.paper" /></label>
  </div>
  <div class="textures">
    <button
      v-for="option in textures"
      :key="option"
      :aria-pressed="s.texture === option"
      @click="s.texture = option"
    >
      <span
        :style="
          background({
            ...s,
            texture: option,
            intensity: Math.max(40, s.intensity),
          })
        "
      />{{ option }}
    </button>
  </div>
  <template v-if="s.texture !== '纯色'">
    <label class="row" v-if="!['雾白', '青绿'].includes(s.texture)"
      >纹理颜色<input type="color" v-model="s.textureColor"
    /></label>
    <label class="row gap-3"
      >背景深浅<input
        type="range"
        min="0"
        max="100"
        v-model.number="s.intensity"
        :style="{ '--pct': s.intensity + '%' }"
      /><span>{{ s.intensity }}%</span></label
    >
  </template>
</template>
<style scoped>
.textures {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
  margin: 5px 0;
}
.textures button {
  padding: 3px 3px 5px;
  font-size: 12px;
  border-radius: 6px;
  border: 1px solid var(--line);
}
.textures button:hover,
.textures button[aria-pressed='true'] {
  border-color: var(--accent);
  color: var(--accent);
}
.textures button[aria-pressed='true'] {
  background: var(--selected);
}
.textures span {
  display: block;
  height: 36px;
  border-radius: 4px;
  margin-bottom: 4px;
  background-position: center;
}
.row label {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
