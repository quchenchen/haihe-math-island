import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { bank, bankGroups } from '../../src/jobs/bank.ts'
import { light, lightGroups } from '../../src/jobs/light.ts'
import { cargo, cargoGroups } from '../../src/jobs/cargo.ts'
import { shop, shopGroups } from '../../src/jobs/shop.ts'
import { farm, farmGroups } from '../../src/jobs/farm.ts'
import { port, portGroups } from '../../src/jobs/port.ts'
import { extra } from '../../src/bonus.ts'
import { lookout } from '../../src/jobs/lookout.ts'
import { mirror } from '../../src/jobs/mirror.ts'
import { pancake } from '../../src/jobs/pancake.ts'
import { mosaic, gate, bridge } from '../../src/jobs/wharf.ts'
import { book, activities } from '../../src/methods/catalog.ts'
import { TRIPS } from '../../src/game.ts'
import { schedules, orders } from '../../src/dispatch.ts'
import { offsets, sizes } from '../../src/progress.ts'

export const chapters = [
  [
    'bank',
    '数位银行',
    '万以上数的认识',
    '先开一次金库，再换个方向，把数字读出来、把读音写回去。碰到近似数，别忘了试试范围两端。',
  ],
  [
    'light',
    '桥头灯塔',
    '角的度量',
    '先找顶点，再找从哪条边开始读。量角器的两圈刻度、钟面上的转角，都藏着起点和方向。',
  ],
  [
    'cargo',
    '码头货栈',
    '多位数乘两位数',
    '试试拆箱口算、修竖式，再交换数字牌。每换一次都看看积变大还是变小，猜猜下一步换哪两张。',
  ],
  [
    'shop',
    '津味早餐铺',
    '加法模型和乘法模型',
    '挑早餐、查订单、安排送餐车。先说出题目里的“每份”和“几份”各指什么，再决定用哪一步计算。',
  ],
  [
    'farm',
    '几何农场',
    '平行四边形和梯形',
    '从给水渠搭支架开始，试着挪动木桩。移动前先猜一猜，哪两条边还会平行？哪条线是高？',
  ],
  [
    'port',
    '海河客流站',
    '条形统计图',
    '有时要画出半格，有时两组图用的刻度不同。先读单位和图例，再判断这次要比人数、差额还是合计。',
  ],
  [
    'quests',
    '寻宝与灯会',
    '4 项支线',
    '打开「地图 → 寻宝」。前三项随时能玩。六站都点亮后，穿过大桥去宝岛，才能开启最后的灯会任务。',
  ],
  [
    'wharf',
    '游乐码头',
    '6 种拓展游戏',
    '打开「地图 → 游乐码头」，任选一项就能玩。每个游戏都能重玩，数字和图形会变化。拓展游戏单独计数。',
  ],
  [
    'ferry',
    '海河摆渡',
    '6 趟航线',
    '点底部「摆渡」，再点右上角的地图图标，进入「航海日志」。六趟可以自由选。图里已点开一个码头，船上还没有乘客。',
  ],
  [
    'charts',
    '派出加班船',
    '6 张客流图',
    '点「摆渡 → 航海日志 → 看客流图，派一艘加班船」。每次派对船后点「再派一艘」换下一张图。先读问题，同样的柱子可能要用不同方法比较。',
  ],
  [
    'explore',
    '探索与建造',
    '4 项自由活动',
    '工地、船屋和背包都能随时打开。追星赛只记录自己的用时，跑完可以拿星砂。这里的活动不改变数学掌握数。',
  ],
].map(([slug, title, unit, intro], i) => ({
  slug,
  title,
  unit,
  intro,
  path: String(i + 1).padStart(2, '0') + '-' + slug + '.md',
}))
const factories = [bank, light, cargo, shop, farm, port]
const groups = [bankGroups, lightGroups, cargoGroups, shopGroups, farmGroups, portGroups]
const stages = ['动手试', '找错处', '独立挑战']
const arcade = [lookout, mirror, pancake, (n) => mosaic(n, () => {}), gate, bridge]
const subjects = ['比增加人数', '只比下午', '比总人数', '柱顶一样高', '区分增减', '两根柱子合起来']
const routes = ['背包', '建造 → 自由搭', '地图 → 追星赛 → 起跑', '摆渡 → 右上角的小屋']
const quests = [
  '收集材料，给探险配一双疾风靴。',
  '在 12 × 12 的工地搭一个对称小台阶，每格最多 7 层。',
  '跟着岛上的方向箭头，按顺序穿过 9 个金色星环。',
  '在 7 × 7 的泊位里给船屋搭一个对称的屋顶，每格最高 5 层。',
]

export async function makeEntries() {
  const list = []
  function add(ch, { title, prompt }, route, group = '') {
    const id = list.length
    list.push({
      number: String(id + 1).padStart(3, '0'),
      ch,
      chapter: chapters[ch].title,
      title,
      prompt,
      route,
      group,
      ...book[id],
    })
  }
  for (const [c, make] of factories.entries()) {
    assert.equal(list.length, offsets[c])
    assert.equal(groups[c].length, sizes[c])
    for (const [g, label] of groups[c].entries())
      for (const [k, step] of stages.entries()) {
        add(c, make(g, k, 1), ['地图', chapters[c].title, label, step].join(' → '), label)
      }
  }
  for (let i = 0; i < 4; i++) {
    const job = extra(i)
    add(6, job, '地图 → 寻宝 → ' + job.title)
  }
  for (const make of arcade) {
    const job = make(1)
    add(7, job, '地图 → 游乐码头 → ' + job.title)
  }
  for (const [i, t] of TRIPS.entries()) {
    const [a, b, c] = t.waiting
    add(
      8,
      {
        title: t.title,
        prompt:
          '直沽 ' +
          a +
          ' 人，棉三 ' +
          b +
          ' 人，金茂 ' +
          c +
          ' 人。船有 ' +
          t.seats +
          ' 个座位，必须坐满。每站最多留 ' +
          t.limit +
          ' 人。每格代表 ' +
          t.unit +
          ' 人。',
      },
      '摆渡 → 航海日志 → 第 ' + (i + 1) + ' 趟',
    )
  }
  for (const [i, q] of schedules.entries())
    add(
      9,
      { title: subjects[i], prompt: orders[q.kind] + ' 蓝色是上午，橙色是下午，每格代表 ' + q.unit + ' 人。' },
      '摆渡 → 航海日志 → 派加班船 → 第 ' + (i + 1) + ' 张图',
    )
  for (const [i, a] of activities.entries()) add(10, { title: a.label, prompt: quests[i] }, routes[i])
  assert.equal(list.length, book.length)
  for (const type of ['number', 'life', 'geometry', 'extra']) {
    const file = new URL('./' + type + '-steps.json', import.meta.url)
    for (const [id, action] of Object.entries(JSON.parse(await readFile(file, 'utf8')))) {
      assert(list[id] && !list[id].action && action.trim(), 'Invalid guide entry ' + id)
      list[id].action = action
    }
  }
  for (const item of list) assert(item.action && item.prompt && item.name && item.reflect, item.title)
  return list
}
