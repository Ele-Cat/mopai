<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Check,
  RotateCcw,
  BookmarkPlus,
  X,
  Plus,
  ImagePlus,
} from 'lucide-vue-next'
import {
  useConfig,
  articles,
  cards,
  fonts,
  sizes,
  recipes,
  type Article,
  type Card,
} from './config'
import { asData } from './document'
const store = useConfig(),
  c = computed(() => store.cfg),
  red = computed(() => c.value.platform === 'red')
const current = computed(() => (red.value ? c.value.red : c.value.wechat))
const library = computed(() => (red.value ? cards : articles))
const mine = computed(() => (red.value ? c.value.myCards : c.value.myArticles))
const detail = ref(false),
  name = ref(''),
  naming = ref(false)
const bg = defineModel<string>({ required: true })
const emit = defineEmits<{ notice: [message: string] }>()
const range = [
  ['size', '正文字号', 12, 24, 1, 'px'],
  ['line', '行间距', 1.2, 2.6, 0.05, ''],
  ['gap', '段落间距', 0, 40, 1, 'px'],
  ['spacing', '字间距', 0, 4, 0.1, 'px'],
  ['padding', '左右留白', 0, 48, 1, 'px'],
  ['radius', '图片圆角', 0, 36, 1, 'px'],
] as const
function apply(v: Card | Article) {
  if ('cover' in v) c.value.red = { ...v }
  else c.value.wechat = { ...v }
  if (red.value) bg.value = ''
}
function saveStyle() {
  if (!name.value.trim()) return
  if (mine.value.length >= 60) return emit('notice', '个人模板已达 60 套')
  if (red.value)
    c.value.myCards.push({ name: name.value.trim(), style: { ...c.value.red } })
  else
    c.value.myArticles.push({
      name: name.value.trim(),
      style: { ...c.value.wechat },
    })
  naming.value = false
  name.value = ''
  emit('notice', '已保存个人模板')
}
async function background(e: Event) {
  const input = e.target as HTMLInputElement
  try {
    if (input.files?.[0]) bg.value = await asData(input.files[0])
  } catch (err) {
    emit('notice', String(err))
  }
  input.value = ''
}
</script>
<template>
  <div class="bar tabs gap-6">
    <button :class="{ chosen: !detail }" @click="detail = false">
      排版样式</button
    ><button :class="{ chosen: detail }" @click="detail = true">细节设置</button
    ><button
      title="重置当前模板"
      class="ico ml-auto"
      @click="apply(library[current.index].style)"
    >
      <RotateCcw />
    </button>
  </div>
  <div class="settings scroll">
    <template v-if="!detail">
      <div class="row">
        <strong>风格模板</strong
        ><button class="subtle" @click="naming = !naming">
          <BookmarkPlus /> 保存为模板
        </button>
      </div>
      <form v-if="naming" class="row gap-2" @submit.prevent="saveStyle">
        <input
          v-model="name"
          maxlength="24"
          placeholder="个人模板名称"
          class="field min-w-0 flex-1"
        /><button class="primary">保存</button>
      </form>
      <div v-if="mine.length" class="flex gap-2 flex-wrap my-2">
        <div
          v-for="(item, i) in mine"
          :key="i"
          class="flex rounded-md border border-[var(--line)]"
        >
          <button class="px-2" @click="apply(item.style)">
            {{ item.name }}</button
          ><button class="ico" title="删除模板" @click="mine.splice(i, 1)">
            <X />
          </button>
        </div>
      </div>
      <div class="presets">
        <button
          v-for="({ style, name }, i) in library"
          :key="name"
          :class="{ picked: i === current.index }"
          :style="{
            '--paint': style.accent,
            '--paper': red ? style.paper : style.accent + '0d',
          }"
          @click="apply(style)"
        >
          <span class="sample" :class="'variant' + i"
            ><b>Aa</b><span><i /><i /></span></span
          ><span>{{ name }}</span
          ><Check v-if="current.index === i" />
        </button>
      </div>
      <div class="row mt-4">
        <strong>主题色</strong
        ><span class="muted font-mono uppercase">{{ current.accent }}</span>
      </div>
      <div class="palette">
        <button
          v-for="v in library"
          :key="v.name"
          :title="v.name"
          :style="{ background: v.style.accent }"
          @click="current.accent = v.style.accent"
        >
          <Check v-if="current.accent === v.style.accent" /></button
        ><label title="自定义颜色"
          ><Plus /><input type="color" v-model="current.accent"
        /></label>
      </div>
      <hr />
      <template v-if="red">
        <strong>图卡比例</strong>
        <div class="seg mt-3 mb-3">
          <button
            v-for="(_, ratio) in sizes"
            :key="ratio"
            class="flex-1"
            :class="{ on: current === c.red && c.red.ratio === ratio }"
            @click="c.red.ratio = ratio"
          >
            {{ ratio }}
          </button>
        </div>
        <label class="row"
          >生成封面<input type="checkbox" v-model="c.red.cover"
        /></label>
        <label class="row"
          >显示页码<input type="checkbox" v-model="c.red.page"
        /></label>
        <p class="muted mb-3">插入分隔线可强制分页</p>
      </template>
      <label v-else class="row"
        >文章类型<select v-model="c.wechat.recipe">
          <option v-for="(_, key) in recipes" :key="key">{{ key }}</option>
        </select></label
      >
      <label class="row"
        >正文字体<select v-model="current.font">
          <option v-for="(_, font) in fonts" :key="font">{{ font }}</option>
        </select></label
      >
      <label
        v-for="[key, label, min, max, step, unit] in range"
        :key="key"
        class="row gap-3"
        >{{ label
        }}<input
          type="range"
          :min="min"
          :max="max"
          :step="step"
          v-model.number="current[key]"
          :style="{ '--pct': ((current[key] - min) / (max - min)) * 100 + '%' }"
        /><span class="num">{{ current[key] }}{{ unit }}</span></label
      >
    </template>
    <template v-else>
      <strong>文字与背景</strong>
      <label class="row"
        >正文颜色<input type="color" v-model="current.ink"
      /></label>
      <label class="row"
        >背景颜色<input type="color" v-model="current.paper"
      /></label>
      <label class="row"
        >文字粗细<select v-model="current.weight">
          <option value="400">常规</option>
          <option value="500">中等</option>
          <option value="600">加粗</option>
        </select></label
      >
      <template v-if="red">
        <label class="row"
          >渐变背景<input type="checkbox" v-model="c.red.gradient"
        /></label>
        <div class="row">
          <label class="link"
            ><ImagePlus /> {{ bg ? '更换' : '选择' }}背景图片<input
              type="file"
              hidden
              accept="image/png,image/jpeg,image/webp"
              @change="background" /></label
          ><button v-if="bg" @click="bg = ''">移除</button>
        </div>
        <p class="muted">背景图片仅在本次使用</p>
        <hr />
        <strong>个人水印</strong
        ><input
          class="field w-full mt-3"
          v-model="c.red.watermark"
          maxlength="36"
          placeholder="@你的昵称"
        />
      </template>
      <template v-else>
        <label class="row"
          >首行缩进<input type="checkbox" v-model="c.wechat.indent" /></label
        ><label class="row"
          >两端对齐<input type="checkbox" v-model="c.wechat.justify"
        /></label>
        <hr />
        <strong>排版组件</strong>
        <label class="row"
          >自动章节编号<input type="checkbox" v-model="c.wechat.number"
        /></label>
        <label class="row"
          >文章导读<input type="checkbox" v-model="c.wechat.toc"
        /></label>
        <label class="row"
          >章节标题<select v-model="c.wechat.heading">
            <option
              v-for="v in ['色块', '竖线', '下划线', '居中', '简约', '标签']"
              :key="v"
            >
              {{ v }}
            </option>
          </select></label
        >
        <label class="row"
          >引用样式<select v-model="c.wechat.quote">
            <option v-for="v in ['引号', '边线', '卡片', '虚线']" :key="v">
              {{ v }}
            </option>
          </select></label
        >
        <label class="row"
          >分隔线<select v-model="c.wechat.divider">
            <option v-for="v in ['短线', '圆点', '虚线', '菱形']" :key="v">
              {{ v }}
            </option>
          </select></label
        >
        <label class="row"
          >加粗强调<select v-model="c.wechat.emphasis">
            <option v-for="v in ['原样', '克制', '标准', '丰富']" :key="v">
              {{ v }}
            </option>
          </select></label
        >
        <label class="row"
          >深色代码块<input type="checkbox" v-model="c.wechat.darkCode"
        /></label>
        <label class="row gap-3"
          >图片间距<input
            type="range"
            min="0"
            max="48"
            v-model.number="c.wechat.imageGap"
          /><span>{{ c.wechat.imageGap }}px</span></label
        >
        <hr />
        <strong>文末签名</strong
        ><input
          class="field mt-3 w-full"
          v-model="c.wechat.signature"
          maxlength="100"
          placeholder="留空时不显示"
        />
      </template>
    </template>
  </div>
</template>
