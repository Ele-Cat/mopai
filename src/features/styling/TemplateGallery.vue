<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useElementSize } from '@vueuse/core'
import { renderWechat } from '@/features/wechat/renderer'
import { articles } from '@/features/wechat/presets'
import { cards } from '@/features/xiaohongshu/presets'
import { frame } from '@/features/xiaohongshu/renderer'
import { profile, theme } from '@/config/styles'
import { Check } from 'lucide-vue-next'
import { useTemplates } from './useTemplates'
const { cfg, library, red, current, apply } = useTemplates()
const root = useTemplateRef<HTMLElement>('root')
const { width } = useElementSize(root)
const scale = computed(() =>
  Math.min(0.59, Math.max(0.33, (width.value - 28) / 2 / 260)),
)
const examples = computed(() => {
  if (red.value)
    return cards.map(({ style }) =>
      frame(
        style,
        {
          cover: true,
          body: `<div style="text-align:${[2, 4].includes(style.index) ? 'center' : 'left'};font-weight:800;font-size:42px;line-height:1.4"><span style="color:${style.accent};font:italic bold 36px Georgia">${['✳', '—', '✿', '§', '◆', '✎', '✦', '☾'][style.index]}</span><br/>让生活慢下来<br/>从散步开始</div>`,
        },
        0,
        5,
        '',
      ),
    )
  const line = (text: string) => ({ type: 'text', text })
  const doc = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [line('给自己一段空白')],
      },
      {
        type: 'paragraph',
        content: [line('沿着家门口的小路走，看看傍晚的天空。')],
      },
      {
        type: 'blockquote',
        content: [{ type: 'paragraph', content: [line('留点时间给自己。')] }],
      },
    ],
  }
  return articles.map(
    ({ style }) =>
      renderWechat(
        doc,
        '',
        {
          ...style,
          ending: '简约署名',
          gap: 9,
          line: 1.52,
          size: 18,
          padding: 13,
        },
        profile.parse({}),
        '',
        '',
      ).html,
  )
})
</script>

<template>
  <div ref="root" class="presets">
    <button
      v-for="({ style, name }, i) in library"
      :key="name"
      :class="{ picked: i === current.index }"
      :aria-pressed="i === current.index"
      :aria-label="name"
      :style="{
        '--paint': style.accent,
        '--paper': red ? style.paper : style.accent + '0d',
      }"
      @click="
        !red && cfg.onlyWechatTheme
          ? Object.assign(current, theme.parse(style))
          : apply(style)
      "
    >
      <div
        aria-hidden="true"
        class="sample"
        :class="{ cardSample: red }"
        :style="{ height: (red ? 215 : 185) * scale + 'px' }"
      >
        <div
          class="mini"
          :style="{ zoom: red ? (scale * 215) / 480 : scale }"
          v-html="examples[i]"
        />
      </div>
      <span>{{ name }}</span>
      <Check v-if="current.index === i" />
    </button>
  </div>
  <label class="row" v-if="!red"
    >换模板时只替换主题<input type="checkbox" v-model="cfg.onlyWechatTheme"
  /></label>
</template>
<style scoped>
.presets {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  margin-top: 6px;
}
.presets button {
  border: 1px solid var(--line);
  border-radius: 8px;
  position: relative;
  text-align: center;
  font-size: 12px;
  padding: 3px 3px 6px;
}
.presets button:hover {
  border-color: var(--paint);
}
.presets .picked {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 0.5px var(--accent);
  color: var(--accent);
  font-weight: 600;
}
.presets svg {
  position: absolute;
  right: -1px;
  top: -1px;
  width: 17px;
  height: 17px;
  color: white;
  padding: 2px;
  stroke-width: 3;
  border-radius: 0 7px;
  background: var(--accent);
}
.sample {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  text-align: left;
  white-space: normal;
  background: var(--paper);
  margin-bottom: 5px;
  border-radius: 5px;
  color-scheme: light;
  font-weight: 400;
}
.mini {
  width: 260px;
  flex: none;
  pointer-events: none;
}
.mini :deep(> section) {
  padding-block: 12px !important;
}
.mini :deep(> section > section:first-child) {
  margin: 0 0 8px !important;
}
.mini :deep(> section > section:last-child) {
  padding: 6px 9px !important;
  margin: 0 !important;
}
.mini :deep(> section > section:last-child > p) {
  display: inline;
}
.cardSample .mini {
  width: 360px;
}
.cardSample .mini :deep([data-body]) {
  top: 40px !important;
  bottom: 27px !important;
}
.presets .sample {
  outline: 1px solid #5e75681c;
  outline-offset: -1px;
}
</style>
