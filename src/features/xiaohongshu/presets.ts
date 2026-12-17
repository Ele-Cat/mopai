import { card } from '@/config/styles'
export const sizes = {
  '3:4': [1080, 1440],
  '1:1': [1080, 1080],
  '4:3': [1440, 1080],
  '9:16': [1080, 1920],
}
const cardSeeds = [
  ['清新薄荷', '#097d63', '#e3f6ec', '#113d34'],
  ['极简白纸', '#212733', '#ffffff', '#232630'],
  ['奶油日记', '#ab6643', '#fff2dc', '#543b2a'],
  ['复古手账', '#855432', '#ede2c7', '#43382c'],
  ['黑金杂志', '#e6c382', '#22211e', '#fff8eb'],
  ['知识便签', '#2259bb', '#edf3ff', '#102855'],
  ['多巴胺彩色', '#d63665', '#fff092', '#451c41'],
  ['深夜阅读', '#bda5fc', '#212339', '#f5efff'],
]
export const cards = cardSeeds.map(([name, accent, paper, ink], index) => ({
  name,
  style: card.parse({
    index,
    accent,
    paper,
    ink,
    font: [3, 4].includes(index) ? '宋体' : '黑体',
    size: 17,
    line: 1.65,
    padding: 28,
    gradient: index === 7,
  }),
}))
