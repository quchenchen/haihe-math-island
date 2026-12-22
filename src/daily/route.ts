import { unlocked } from './rewards.ts'

// Stable order in the save. Source references stay visible even when a section
// of the paper is split across islands or a challenge is played out of order.
export const routes = [
  {
    name: '火星来信',
    scene: '小海鸥收到四串距离。把数位和单位校准，才能读懂这封太空来信。',
    color: '#e35937',
    stamp: '火星探测器',
    tasks: [
      ['f1a', '一 · 1 ⑴⑵', '破译火星电报'],
      ['c1', '二 · 1', '找出 6 的位置'],
      ['f1b', '一 · 1 ⑶', '给四段航程排队'],
      ['f3a', '一 · 3 上排', '修好比较信号灯'],
    ],
  },
  {
    name: '校准罗盘',
    scene: '领航员弄丢了角度表。折出标准角，再给灯塔画一条新光线。',
    color: '#0089ba',
    stamp: '远洋罗盘',
    tasks: [
      ['f2', '一 · 2', '圆纸折三次'],
      ['c3', '二 · 3', '握好方向盘'],
      ['c4', '二 · 4', '两块直角板的秘密'],
      ['d1', '四 · 1', '量角，再画一个角'],
    ],
  },
  {
    name: '药田测绘',
    scene: '两种药草共用一块地。拆开大长方形，找出每一行竖式对应的田。',
    color: '#279868',
    stamp: '白芍花',
    tasks: [
      ['k1a', '三 · 1 上排', '口算热身赛'],
      ['f3b', '一 · 3 下排', '不算出积也能比'],
      ['c2', '二 · 2', '把竖式种进田里'],
      ['k2a', '三 · 2 ①', '给两个积对位'],
    ],
  },
  {
    name: '新城修路',
    scene: '新区的路要怎么铺才最短？先在图纸上找平行线，再定下动工的方向。',
    color: '#a86c25',
    stamp: '海河大桥',
    tasks: [
      ['f6', '一 · 6', '两张纸的重叠区'],
      ['f9', '一 · 9', '搜集平行四边形'],
      ['c6', '二 · 6', '剪开后多了几条边'],
      ['d2', '四 · 2', '从新区修一条近路'],
    ],
  },
  {
    name: '机关工坊',
    scene: '工坊的齿轮停了。找出数字的规律，再算出折纸机关的开合角度。',
    color: '#8159bc',
    stamp: '折纸风车',
    tasks: [
      ['k1b', '三 · 1 下排', '整十数快递'],
      ['f8', '一 · 8', '重复数字密码锁'],
      ['k2b', '三 · 2 ②', '别让中间的 0 溜走'],
      ['f10', '一 · 10', '找出藏起来的角'],
    ],
  },
  {
    name: '绿色集市',
    scene: '替学校采购，帮茶商对账，再给集市算一笔减塑账。',
    color: '#008e8c',
    stamp: '清香茶壶',
    tasks: [
      ['f5', '一 · 5', '书屋省钱计划'],
      ['f7', '一 · 7', '挑鼠标，算找零'],
      ['w1', '五 · 1', '倒推茶叶的原价'],
      ['c5', '二 · 5', '少用一亿个塑料袋'],
    ],
  },
  {
    name: '丝路商队',
    scene: '彩塑和丝巾就要装车了。清点货物，读懂账本，替商队挑个省钱的方案。',
    color: '#cd5178',
    stamp: '丝路驼铃',
    tasks: [
      ['k2c', '三 · 2 ③', '给整十数留个位'],
      ['w2', '五 · 2', '彩塑预算够用吗'],
      ['w4a', '五 · 4 ⑴⑵', '丝巾仓库读图员'],
      ['w4b', '五 · 4 ⑶', '两种优惠大比拼'],
    ],
  },
  {
    name: '赶上首映',
    scene: '算好路程与时间，帮奇奇赶上首映。最后一封是加分信，想挑战再打开。',
    color: '#3264bc',
    stamp: '首映电影票',
    tasks: [
      ['k2d', '三 · 2 ④', '交换因数来验算'],
      ['f4', '一 · 4', '看到算式，反推问题'],
      ['w3', '五 · 3', '按时抵达西安'],
      ['extra', '选做题', '提前四分钟的秘密'],
    ],
  },
] as const

export const cards = routes.flatMap((route, island) =>
  route.tasks.map(([id, source, label], step) => ({ id, source, label, island, step, optional: id === 'extra' })),
)
export const stages = (island: number) => cards.flatMap((c, i) => (c.island === island && !c.optional ? [i] : []))
export const required = cards.filter((c) => !c.optional).length

export type Mark = {
  won: boolean
  misses: number
  aided: number // pending hints/mistakes, one bit for each of the three versions
  retry: boolean
  solo: number // independent transfer wins, bits 0 and 1
  next: 1 | 2
  due: number
}
export type DailyLog = { date: number; run?: number[]; marks: Mark[]; feathers: number[]; buddy: number }

export function localDay(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
}
export function newDaily(date = localDay()): DailyLog {
  return {
    date,
    run: [],
    feathers: [],
    buddy: 0,
    marks: cards.map(() => ({ won: false, misses: 0, aided: 0, retry: false, solo: 0, next: 1, due: 0 })),
  }
}
const integer = (x: number, max: number) => Number.isSafeInteger(x) && x >= 0 && x <= max
export function validDaily(input: unknown): input is DailyLog {
  if (!input || typeof input !== 'object') return false
  const d = input as DailyLog
  return (
    integer(d.date, 100000000) &&
    Array.isArray(d.marks) &&
    d.marks.length === cards.length &&
    d.marks.every(
      (m) =>
        m &&
        typeof m.won === 'boolean' &&
        typeof m.retry === 'boolean' &&
        integer(m.misses, 1000000) &&
        integer(m.aided, 7) &&
        integer(m.solo, 3) &&
        (m.next === 1 || m.next === 2) &&
        integer(m.due, 100000000) &&
        (m.won || !m.solo),
    ) &&
    (d.run === undefined ||
      (Array.isArray(d.run) &&
        d.run.length <= cards.length &&
        new Set(d.run).size === d.run.length &&
        d.run.every((i) => integer(i, cards.length - 1) && d.marks[i].won))) &&
    Array.isArray(d.feathers) &&
    d.feathers.length <= cards.length &&
    new Set(d.feathers).size === d.feathers.length &&
    d.feathers.every((i) => integer(i, cards.length - 1) && d.marks[i].won) &&
    integer(d.buddy, 6) &&
    unlocked(d, d.buddy)
  )
}
export const complete = (d: DailyLog, island: number) => stages(island).every((i) => d.marks[i].won)
export const mastered = (m: Mark) => m.won && m.solo === 3 && !m.retry
export function dueList(d: DailyLog, date = localDay()) {
  return d.marks
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => m.retry || (m.won && !mastered(m) && m.due <= date))
    .sort(
      (a, b) => Number(b.m.retry) - Number(a.m.retry) || b.m.misses - a.m.misses || a.m.due - b.m.due || a.i - b.i,
    )
    .map((r) => r.i)
}
// One continuous paper. Only review reminders use the calendar. A replay
// clears the paper's checkmarks, never the child's practice history or prizes.
// Old saves without a run list already record their first pass in marks.
export const delivered = (d: DailyLog, i: number) => (d.run ? d.run.includes(i) : d.marks[i].won)
export const runTotal = (d: DailyLog) => cards.filter((c, i) => !c.optional && delivered(d, i)).length
export const islandDone = (d: DailyLog, n: number) => stages(n).every((i) => delivered(d, i))
export function nextLetter(d: DailyLog, after = -1) {
  // Free selection may start in the middle of the course. Wrap once to
  // pick up skipped mail, always leaving the bonus to the player's choice.
  for (let n = 1; n <= cards.length; n++) {
    const i = (after + n) % cards.length
    if (!cards[i].optional && !delivered(d, i)) return i
  }
  return -1
}
export const focusIsland = (d: DailyLog) => cards[nextLetter(d)]?.island ?? routes.length - 1
export function rerun(d: DailyLog, date = localDay()) {
  if (nextLetter(d) !== -1) return false
  d.date = date
  d.run = []
  return true
}
export function assist(m: Mark, v: number, mistake: boolean, date = localDay()) {
  m.aided |= 1 << v
  m.retry = true
  m.due = date
  if (mistake) m.misses = Math.min(1000000, m.misses + 1)
  if (v !== 0) m.solo &= ~(1 << (v - 1))
}
export function deliver(d: DailyLog, i: number, v: number, date = localDay()) {
  const m = d.marks[i],
    island = cards[i].island
  if (v !== 0 && !m.won) throw new Error('先完成原题再试变式')
  const first = !m.won
  const clean = (m.aided & (1 << v)) === 0
  m.aided &= ~(1 << v)
  if (v === 0 && d.run && !delivered(d, i)) d.run.push(i)
  m.won = true
  if (first) m.due = date + (clean ? 1 : 0)
  if (v !== 0) {
    if (clean) {
      m.solo |= 1 << (v - 1)
      m.retry = false
    }
    m.next = v === 1 ? 2 : 1
    m.due = mastered(m) ? 0 : date + (clean ? 2 : 0)
  }
  const stamp = first && !cards[i].optional && complete(d, island)
  const feather = mastered(m) && !d.feathers.includes(i)
  if (feather) d.feathers.push(i)
  return { first, clean, stamp, feather }
}
