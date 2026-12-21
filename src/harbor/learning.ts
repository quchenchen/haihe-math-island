// Stable IDs follow the seven sections of the child's checklist, independently of the 84 original missions.
export const sections = [
  '万以上数的认识',
  '角的度量',
  '多位数乘两位数',
  '加法模型和乘法模型',
  '平行四边形和梯形',
  '条形统计图',
  '综合与实践',
]
export const starts = [0, 7, 12, 18, 24, 30, 31, 34]
export const topics = [
  '算盘读写大数',
  '万级、个级与数位意义',
  '比较大数',
  '改写成万或亿',
  '四舍五入求近似数',
  '组成与数位顺序',
  '近似数与大小填框',
  '五种角的分类',
  '射线与数角',
  '按度数画角',
  '量角器读数',
  '三角尺拼角',
  '整十整百口算',
  '竖式每一步的含义',
  '含 0 的竖式笔算',
  '用积的变化比大小',
  '长方形面积的变化',
  '购物估大与估小',
  '画图找总量与分量',
  '单价、数量与总价',
  '优惠省了多少钱',
  '买几赠几',
  '里程差与速度',
  '路程、速度与时间',
  '平行与垂直符号',
  '线上、线外过点作垂线',
  '画长方形',
  '平行四边形的边与角',
  '梯形各部分与分类',
  '四边形的联系',
  '读图、补图与分析',
  '从一次测量推算一亿',
  '八个方向与相对位置',
  '按方向找位置',
]
export const sectionOf = (id: number) => starts.findIndex((x) => x > id) - 1
export type RecordCard = {
  wins: number
  mistakes: number
  assisted: boolean
  failed: boolean
  solo: boolean // Independent first build qualifies for a later transfer
  seal: boolean // Permanent unlock, even when a previously solved topic needs another look
  retry: boolean
  last: number
  between: number[] // different other topics completed since the previous success
}
export type Log = { cards: RecordCard[]; count: number }
export function newLog(): Log {
  return {
    count: 0,
    cards: topics.map(() => ({
      wins: 0,
      mistakes: 0,
      assisted: false,
      failed: false,
      solo: false,
      seal: false,
      retry: false,
      last: 0,
      between: [],
    })),
  }
}
const uint = (x: unknown, n = 1000000) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= n
export function validLog(input: unknown): input is Log {
  if (!input || typeof input !== 'object') return false
  const l = input as Log
  return (
    uint(l.count, 34000000) &&
    Array.isArray(l.cards) &&
    l.cards.length === topics.length &&
    l.cards.every(
      (r, i) =>
        r &&
        uint(r.wins) &&
        uint(r.mistakes) &&
        uint(r.last, l.count) &&
        [r.assisted, r.failed, r.solo, r.seal, r.retry].every((x) => typeof x === 'boolean') &&
        (!r.seal || (r.solo && r.wins >= 2)) &&
        (!r.solo || r.wins >= 1) &&
        !!r.wins === !!r.last &&
        (!(r.failed || r.assisted) || r.retry) &&
        Array.isArray(r.between) &&
        r.between.length <= 7 &&
        new Set(r.between).size === r.between.length &&
        r.between.every((id) => uint(id, topics.length - 1) && id !== i),
    ) &&
    l.cards.reduce((n, c) => n + c.wins, 0) === l.count &&
    l.cards.some((c) => !lesson(c).waiting) &&
    l.cards.every(
      (c) =>
        c.between.length <= l.count - c.last &&
        (!c.between.length || c.wins > 0) &&
        c.between.every((k) => l.cards[k].wins > 0),
    )
  )
}
export function totals(log: Log) {
  const done = log.cards.filter((c) => c.wins).length
  const unlocked = log.cards.filter((c) => c.seal).length
  const mastered = log.cards.filter((c) => c.seal && !c.retry).length
  const retry = log.cards.filter((c) => c.retry).length
  return { done, unlocked, mastered, retry, capacity: 1 + done + unlocked }
}
export function markHelp(c: RecordCard, kind: 'failed' | 'assisted') {
  if (kind === 'failed') c.mistakes = Math.min(1000000, c.mistakes + 1)
  c[kind] = c.retry = true
}
export function lesson(c: RecordCard) {
  // A guided pass earns a plot, never a seal. Require another independent first
  // build, two other skills, then a differently worded test with fresh data.
  const waiting = c.solo ? Math.max(0, 2 - c.between.length) : 0
  const stage = c.solo && !waiting ? 1 : 0
  const followup = c.seal && !c.retry && c.between.length >= 7
  const label =
    c.assisted || c.failed
      ? '继续修正'
      : waiting
        ? '自由练习'
        : c.retry
          ? '再试一次'
          : followup
            ? '温习'
            : c.seal
              ? '再挑战'
              : stage
                ? '独立验收'
                : '首建'
  return { stage, waiting, label, followup, seed: c.wins + 1 }
}
export function finish(log: Log, id: number) {
  const c = log.cards[id]
  const { stage, waiting } = lesson(c)
  const clean = !(c.assisted || c.failed)
  const first = !c.wins
  const seal = clean && stage === 1 && !c.seal
  const earned = Number(first) + Number(seal)
  if (c.wins < 1000000) {
    c.wins++
    log.count++
  }
  // Practising while waiting must neither bypass the interval nor reset it.
  if (!waiting) {
    c.last = log.count
    c.between = []
    if (clean) {
      if (stage === 1) c.seal = true
      c.solo = true
      c.retry = false
    }
  }
  c.failed = c.assisted = false
  for (const other of log.cards) {
    if (c !== other && other.wins && other.between.length < 7 && !other.between.includes(id)) other.between.push(id)
  }
  return { clean, first, seal, earned, waiting }
}
export const status = (c: RecordCard) =>
  c.assisted || c.failed
    ? '待修正'
    : c.retry
      ? '待复练'
      : c.seal
        ? '已掌握'
        : c.solo
          ? lesson(c).waiting
            ? '待巩固'
            : '可验收'
          : '未开工'
// Alternate recovery, unseen work, independent transfer and occasional older seals.
// A favourite topic and tapping the same wrong answer cannot advance the interval.
export function recommend(log: Log) {
  const cards = log.cards
  const order = cards.map((_, i) => i)
  const oldest = (ids: number[]) => ids.sort((a, b) => cards[a].last - cards[b].last || a - b)[0]
  const rescue = order.filter(
    (i) =>
      cards[i].retry &&
      !lesson(cards[i]).waiting &&
      (!cards[i].wins || cards[i].between.length || cards[i].failed || cards[i].assisted),
  )
  const transfers = order.filter((i) => !cards[i].seal && !cards[i].retry && lesson(cards[i]).stage)
  const reviews = order.filter((i) => lesson(cards[i]).followup)
  const newWork = order.filter((i) => !cards[i].wins && !cards[i].retry)
  // Rotate sections and pick their least explored skill. First voyage starts with placing a warehouse.
  const route = [
    33, 30, 19, 8, 0, 24, 12, 32, 18, 9, 6, 25, 13, 31, 21, 10, 1, 26, 14, 20, 7, 2, 27, 15, 22, 11, 3, 28, 16, 23, 4,
    29, 17, 5,
  ]
  const next = route.find((i) => newWork.includes(i))
  if (rescue.length) return oldest(rescue)
  if (log.count % 6 === 5 && reviews.length) return oldest(reviews)
  if (transfers.length && (next === undefined || log.count % 2 === 1)) return oldest(transfers)
  if (next !== undefined) return next
  return oldest(order.filter((i) => !lesson(cards[i]).waiting)) ?? 0
}

export function pennants(log?: Log) {
  return sections.map((_, i) => {
    const group = log?.cards.slice(starts[i], starts[i + 1])
    return group?.every((c) => c.seal) ? 2 : group?.every((c) => c.wins) ? 1 : 0
  })
}
