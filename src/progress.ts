import { type Log, totals, validLog } from './harbor/learning.ts'
import { type District, validDistricts } from './harbor/planner-model.ts'
import { type DailyLog, validDaily } from './daily/route.ts'
import { skyGround } from './daily/sky-map.ts'

// Progress is local and timeless. Returning after a long break never removes a prize.
export const sizes = [5, 5, 5, 5, 4, 4]
export const offsets = [0, 15, 30, 45, 60, 72]
export type Mark = {
  seed: number
  wins: number
  solo: number
  misses: number
  retry: boolean
  assisted: boolean
  tried: boolean
}
export type Progress = {
  marks: Mark[]
  bag: number[]
  picked: number[]
  crafts: boolean[]
  worn: boolean[]
  position: number[]
  standOn?: number
  bonus: boolean[]
  day: boolean
  best: number
  last: number
  builds: number[][]
  daily?: DailyLog
  harbor?: { log: Log; districts: District[] }
  wharf?: { clears: number[]; tiles: number[] }
}
export function newProgress(): Progress {
  return {
    marks: Array.from({ length: 84 }, () => ({
      seed: 1,
      wins: 0,
      solo: 0,
      misses: 0,
      retry: false,
      assisted: false,
      tried: false,
    })),
    bag: [0, 0, 0],
    picked: [],
    crafts: [false, false, false, false, false],
    worn: [false, false, false, false, false],
    position: [0, 8, 0],
    bonus: [false, false, false, false],
    day: true,
    best: 0,
    last: -1,
    builds: Array.from({ length: 144 }, () => []),
  }
}
const int = (v: unknown, m = 1000000) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= m
function bools(v: unknown, n: number) {
  return Array.isArray(v) && v.length === n && v.every((t) => typeof t === 'boolean')
}
export function validProgress(v: unknown): v is Progress {
  if (v === null || typeof v !== 'object') return false
  const p = v as Progress
  if (p.daily !== undefined && !validDaily(p.daily)) return false
  if (p.harbor !== undefined) {
    if (!p.harbor || !validLog(p.harbor.log)) return false
    const { capacity, unlocked } = totals(p.harbor.log)
    if (!validDistricts(p.harbor.districts, p.builds, unlocked) || p.harbor.districts.length > capacity) return false
  }
  if (p.wharf !== undefined) {
    const v = p.wharf
    if (
      !v ||
      !Array.isArray(v.clears) ||
      v.clears.length !== 6 ||
      !v.clears.every((n) => int(n)) ||
      !Array.isArray(v.tiles) ||
      (v.tiles.length !== 0 && v.tiles.length !== 100) ||
      !v.tiles.every((n) => int(n, 2))
    )
      return false
  }
  return (
    Array.isArray(p.marks) &&
    p.marks.length === 84 &&
    p.marks.every(
      (m) =>
        m &&
        int(m.seed, 2147483647) &&
        m.seed >= 1 &&
        int(m.wins) &&
        int(m.misses) &&
        int(m.solo) &&
        m.solo <= m.wins &&
        [m.retry, m.assisted, m.tried].every((x) => typeof x === 'boolean'),
    ) &&
    Array.isArray(p.bag) &&
    p.bag.length === 3 &&
    p.bag.every((x) => int(x)) &&
    Array.isArray(p.picked) &&
    p.picked.length <= 36 &&
    new Set(p.picked).size === p.picked.length &&
    p.picked.every((x) => int(x, 35)) &&
    bools(p.crafts, 5) &&
    bools(p.worn, 5) &&
    p.worn.every((b, i) => !b || p.crafts[i]) &&
    bools(p.bonus, 4) &&
    typeof p.day === 'boolean' &&
    int(p.best, 9999999) &&
    (p.last === -1 || int(p.last, 83)) &&
    (p.standOn === undefined || int(p.standOn, 7)) &&
    Array.isArray(p.position) &&
    p.position.length === 3 &&
    p.position.every((n) => Number.isFinite(n)) &&
    (p.position.every((n) => Math.abs(n) < 100) ||
      (Math.abs(p.position[2]) < 100 && skyGround(p.position[0], p.position[1]))) &&
    Array.isArray(p.builds) &&
    p.builds.length === 144 &&
    p.builds.every((col) => Array.isArray(col) && col.length <= 7 && col.every((c) => int(c, 9)))
  )
}
export function seedNext(m: Mark) {
  m.seed = m.seed >= 2147483647 ? 1 : m.seed + 1
  m.assisted = m.tried = false
}
export function win(p: Progress, id: number) {
  const m = p.marks[id],
    clean = !m.assisted && !m.tried
  const drop = m.wins ? 1 : 3
  m.wins = Math.min(1000000, m.wins + 1)
  m.retry = !clean
  if (clean) m.solo = Math.min(1000000, m.solo + 1)
  p.bag[2] = Math.min(1000000, p.bag[2] + drop)
  p.bag[id % 2] = Math.min(1000000, p.bag[id % 2] + 2)
  p.last = id
  p.picked = []
  seedNext(m)
  return { clean, drop }
}
export function groupInfo(p: Progress, start: number) {
  const marks = p.marks.slice(start, start + 3)
  const count = marks.filter((m) => m.wins > 0).length
  const review = marks.some((m) => m.retry)
  // Independent transfer plus independent success in another format are both required.
  const mastered = !review && marks[2].solo > 0 && (marks[0].solo > 0 || marks[1].solo > 0)
  return { count, review, mastered }
}
export function report(p: Progress, station: number) {
  const first = offsets[station],
    n = sizes[station]
  const groups = Array.from({ length: n }, (_, g) => groupInfo(p, first + 3 * g))
  const done = groups.reduce((sum, g) => sum + g.count, 0)
  const lit = groups.every((g) => g.count >= 1)
  return { done, lit, groups, mastered: groups.filter((g) => g.mastered).length }
}
export function lights(p: Progress) {
  return sizes.map((_, i) => report(p, i).lit)
}
export function reviewList(p: Progress) {
  return p.marks
    .map((m, i) => ({ m, i }))
    .filter((x) => x.m.retry)
    .sort((a, b) => b.m.misses - a.m.misses || a.i - b.i)
    .map((e) => e.i)
}
export const recipes = [
  { title: '疾风靴', what: '走路和寻宝时加速', need: [2, 1, 1] },
  { title: '弹簧背包', what: '跳得更高，背包变成橙色', need: [2, 3, 2] },
  { title: '星光磁铁', what: '自动吸取更远的材料', need: [0, 3, 4] },
  { title: '海鸥队长帽', what: '戴上金色船长帽', need: [4, 2, 6] },
  { title: '彩虹尾迹', what: '走过的地方留下彩色方块', need: [6, 6, 10] },
]
export function craft(p: Progress, id: number) {
  const item = recipes[id]
  if (!item || p.crafts[id] || item.need.some((x, i) => x > p.bag[i])) return false
  item.need.forEach((x, i) => (p.bag[i] -= x))
  p.crafts[id] = p.worn[id] = true
  return true
}

export function wharf(p: Progress) {
  return p.wharf ?? (p.wharf = { clears: Array<number>(6).fill(0), tiles: [] })
}
export function claimWharf(p: Progress, i: number) {
  const book = wharf(p)
  if (!int(i, 5)) return 0
  const prize = book.clears[i] === 0 ? 5 : 1
  book.clears[i] = Math.min(1000000, book.clears[i] + 1)
  p.bag[2] = Math.min(1000000, p.bag[2] + prize)
  return prize
}

// A short trip always leaves room for discovery. Replays favor the missing
// transfer task and skip mastered groups while any other group needs attention.
export function nextTrip(p: Progress) {
  const reviews = reviewList(p)
  const trip = reviews.slice(0, 2)
  const first = p.last < 0 ? 0 : Math.floor(p.last / 3)
  const order = Array.from({ length: 28 }, (_, i) => ((i + first) % 28) * 3)
  const unseen = order.find((id) => {
    const g = groupInfo(p, id)
    return !g.count && !g.review
  })
  if (unseen !== undefined) trip.push(unseen)
  for (const id of order) {
    if (trip.length === 3) break
    const g = groupInfo(p, id)
    if (g.mastered || g.review || !g.count) continue
    const k = p.marks[id + 2].solo === 0 ? id + 2 : p.marks[id].solo === 0 ? id : id + 1
    trip.push(k)
  }
  if (trip.length === 0) {
    const least = p.marks.map((m, i) => ({ i, score: m.wins })).sort((a, b) => a.score - b.score)
    for (const { i } of least)
      if (trip.length < 3 && trip.every((prev) => Math.floor(prev / 3) !== Math.floor(i / 3))) trip.push(i)
  }
  return trip
}
