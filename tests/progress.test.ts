import { test } from 'node:test'
import { deepStrictEqual as same, equal, notStrictEqual, ok } from 'node:assert/strict'
import {
  craft,
  groupInfo,
  lights,
  newProgress,
  offsets,
  recipes,
  report,
  reviewList,
  seedNext,
  sizes,
  validProgress,
  win,
  type Progress,
} from '../src/progress.ts'
import { fresh, load, parseSave, save } from '../src/save.ts'

const maxSeed = 2147483647
function restored(p: Progress) {
  const copy = parseSave(JSON.stringify({ ...fresh(), adventure: p }))?.adventure
  ok(copy, '冒险记录应能随摆渡备份恢复')
  return copy
}

test('旧版摆渡存档首次接入小岛，保留船屋、通航记录、未完成计划和偏好', () => {
  const old = fresh()
  delete old.adventure
  old.current = 1
  old.selected = 2
  old.sound = false
  old.completed[0] = old.independent[0] = true
  old.helped[1] = true
  old.plans[1] = [2, 8, 1]
  old.blocks[48] = [0, 1, 5, 8, 9]
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let raw = JSON.stringify(old)
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value
      },
    },
  })
  try {
    const data = load()
    // The island initializes a missing adventure when it is first opened.
    const adventure = (data.adventure ??= newProgress())
    same(adventure, newProgress())
    win(adventure, 83)
    adventure.builds[143] = [0, 1, 2, 3, 4, 5, 9]
    ok(save(data))
    const { adventure: copy, ...ferry } = load()
    same(copy, adventure)
    same(ferry, old)
    const saved = raw
    adventure.builds[143].push(1)
    equal(save(data), false)
    equal(raw, saved, '不合法的工地不能覆盖原存档')
  } finally {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

test('六站共 28 组、84 条独立记录，工地 144 根柱子和船屋互不影响', () => {
  const state = newProgress()
  ok(validProgress(state))
  same(sizes, [5, 5, 5, 5, 4, 4])
  same(offsets, [0, 15, 30, 45, 60, 72])
  const ids = sizes.flatMap((n, s) => Array.from({ length: n * 3 }, (_, i) => offsets[s] + i))
  same(
    ids,
    Array.from({ length: 84 }, (_, i) => i),
  )
  equal(state.marks.length, 84)
  equal(new Set(state.marks).size, 84)
  equal(state.builds.length, 12 * 12)
  equal(new Set(state.builds).size, 12 * 12)
  same(lights(state), [false, false, false, false, false, false])
  same(reviewList(state), [])
  equal(state.last, -1)
  const other = newProgress()
  for (const key of ['bag', 'marks', 'builds', 'picked', 'crafts', 'worn', 'bonus', 'position'] as const)
    notStrictEqual(state[key], other[key])
  state.builds[0].push(8, 9)
  win(state, 0)
  same(state.builds[1], [])
  same(other, newProgress())
})

test('主动变题保留复习与历史统计，清空当题痕迹，种子到达上界后重新从 1 开始', () => {
  const state = newProgress()
  const m = state.marks[41]
  Object.assign(m, { wins: 4, solo: 2, misses: 7, retry: true, assisted: true, tried: true })
  seedNext(m)
  same(m, { wins: 4, solo: 2, misses: 7, retry: true, assisted: false, tried: false, seed: 2 })
  same(reviewList(state), [41])
  m.seed = maxSeed
  ok(validProgress(state))
  seedNext(m)
  equal(m.seed, 1)
  equal(state.marks[40].seed, 1)
  same(restored(state), state)
})

test('首次与重玩奖励分开计算，每趟只换自己的题，已拾取的材料重新出现', () => {
  const p = newProgress()
  p.picked = [1, 8, 22, 35]
  same(win(p, 0), { clean: true, drop: 3 })
  same(p.bag, [2, 0, 3])
  same(p.picked, [])
  equal(p.last, 0)
  same(p.marks[0], { seed: 2, wins: 1, solo: 1, misses: 0, retry: false, tried: false, assisted: false })
  same(win(p, 0), { clean: true, drop: 1 })
  same(p.bag, [4, 0, 4])
  equal(p.marks[0].seed, 3)
  equal(p.marks[0].solo, 2)
  equal(p.marks[1].seed, 1)
  equal(report(p, 0).done, 1, '重复通过同一项不会多记一个完成项目')
  p.marks[83].assisted = true
  same(win(p, 83), { clean: false, drop: 3 })
  equal(p.last, 83)
  same(p.bag, [4, 2, 7])
  equal(p.marks[83].wins, 1)
  equal(p.marks[83].solo, 0)
  equal(p.marks[83].retry, true)
  same(restored(p), p)
})

test('看提示或先答错都不算独立完成，换题后独立通过才移出复习单', () => {
  for (const flag of ['assisted', 'tried'] as const) {
    const p = newProgress()
    const m = p.marks[2]
    m[flag] = true
    m.retry = true
    if (flag === 'tried') m.misses++
    const copy = restored(p)
    same(reviewList(copy), [2])
    same(win(copy, 2), { clean: false, drop: 3 })
    same(reviewList(copy), [2])
    equal(copy.marks[2].solo, 0)
    equal(copy.marks[2].seed, 2)
    equal(copy.marks[2].assisted, false)
    equal(copy.marks[2].tried, false)
    const next = restored(copy)
    same(win(next, 2), { clean: true, drop: 1 })
    same(reviewList(next), [])
    equal(next.marks[2].solo, 1)
    equal(next.marks[2].wins, 2)
    equal(next.marks[2].misses, flag === 'tried' ? 1 : 0)
  }
})

test('同组须独立完成迁移题和另一种任务，复习未清时保留完成数并暂停掌握标记', () => {
  for (const second of [0, 1]) {
    const p = newProgress()
    const start = 81
    win(p, start + second)
    win(p, start + second)
    same(groupInfo(p, start), { count: 1, review: false, mastered: false })
    win(p, start + 2)
    same(groupInfo(p, start), { count: 2, review: false, mastered: true })
    const missing = start + 1 - second
    p.marks[missing].assisted = true
    win(p, missing)
    same(groupInfo(p, start), { count: 3, review: true, mastered: false })
    equal(report(p, 5).mastered, 0)
    win(p, missing)
    same(groupInfo(p, start), { count: 3, review: false, mastered: true })
    equal(report(p, 5).mastered, 1)
  }
  const p = newProgress()
  win(p, 0)
  win(p, 1)
  equal(groupInfo(p, 0).mastered, false, '只有操作和辨错还缺迁移')
})

test('复习单优先展示失误较多的任务，同次数按原任务顺序，不打乱存档', () => {
  const p = newProgress()
  for (const [id, misses] of [
    [83, 1],
    [74, 4],
    [12, 4],
    [20, 0],
    [1, 2],
  ]) {
    p.marks[id].misses = misses
    p.marks[id].retry = true
  }
  p.marks[0].misses = 8
  const before = structuredClone(p)
  same(reviewList(p), [12, 74, 1, 83, 20])
  same(p, before)
  win(p, 74)
  same(reviewList(p), [12, 1, 83, 20])
})

test('每组任一项完成可点灯，重复同组不能替代漏组，六站全亮无需全部掌握', () => {
  const p = newProgress()
  for (let site = 0; site < sizes.length; site++) {
    const start = offsets[site]
    for (let g = 0; g < sizes[site]; g++) {
      equal(report(p, site).lit, false)
      const id = start + 3 * g + (g % 3)
      p.marks[id].assisted = true
      win(p, id)
      equal(report(p, site).lit, g + 1 === sizes[site], '使用提示完成也能点灯')
      win(p, id)
      equal(report(p, site).done, g + 1)
    }
    same(
      lights(p),
      sizes.map((_, i) => i <= site),
    )
    equal(report(p, site).mastered, 0)
  }
  equal(p.marks.filter((m) => m.wins).length, 28)
  for (let id = 0; id < 84; id++) win(p, id)
  for (let site = 0; site < sizes.length; site++) {
    const r = report(p, site)
    equal(r.done, sizes[site] * 3)
    equal(r.mastered, sizes[site])
    equal(r.lit, true)
  }
  same(lights(restored(p)), [true, true, true, true, true, true])
  same(reviewList(p), [])
})

test('五个配方只在材料充足时扣料并自动装备，重复合成和未知配方不扣料', () => {
  same(
    recipes.map((r) => r.need),
    [
      [2, 1, 1],
      [2, 3, 2],
      [0, 3, 4],
      [4, 2, 6],
      [6, 6, 10],
    ],
  )
  for (const [id, recipe] of recipes.entries()) {
    for (const [i, cost] of recipe.need.entries()) {
      if (!cost) continue
      const p = newProgress()
      p.bag = [...recipe.need]
      p.bag[i]--
      const before = structuredClone(p)
      equal(craft(p, id), false)
      same(p, before)
    }
    const p = newProgress()
    p.bag = recipe.need.map((n) => n * 2)
    equal(craft(p, id), true)
    same(p.bag, recipe.need)
    equal(p.crafts[id], true)
    equal(p.worn[id], true)
    p.worn[id] = false
    const saved = restored(p)
    for (const invalid of [id, -1, recipes.length, 1.5]) equal(craft(p, invalid), false)
    same(p, saved)
  }
})

test('有效边界、白天夜晚、任务、装备、竞速、建造及支线可往返备份', () => {
  const p = newProgress()
  p.marks[83] = { seed: maxSeed, wins: 7, solo: 7, misses: 10, assisted: false, tried: true, retry: true }
  p.last = 83
  p.position = [-5.525, 4.3, -2.8]
  p.bag = [50, 80, 200]
  p.picked = Array.from({ length: 36 }, (_, id) => id)
  p.bonus = [true, true, true, false]
  p.day = false
  p.best = 12345
  p.builds[0] = [0, 1, 2, 3, 4, 5, 6]
  p.builds[143] = [7, 8, 9]
  for (let i = 0; i < recipes.length; i++) ok(craft(p, i))
  p.worn[1] = false
  ok(validProgress(p))
  same(restored(p), p)
})

test('缺字段、越界材料、无来源装备、非法任务或建造记录都拒绝导入', () => {
  const p = newProgress()
  function reject(value: unknown) {
    equal(validProgress(value), false)
    equal(parseSave(JSON.stringify({ ...fresh(), adventure: value })), null)
  }
  for (const item of [null, 0, false, '', [], {}]) reject(item)
  for (const key of Object.keys(p)) {
    const partial: Record<string, unknown> = { ...p }
    delete partial[key]
    reject(partial)
  }
  for (const missing of Object.keys(p.marks[0])) {
    const mark: Record<string, unknown> = { ...p.marks[0] }
    delete mark[missing]
    reject({ ...p, marks: [...p.marks.slice(1), mark] })
  }
  for (const bad of [
    { seed: 0 },
    { seed: -1 },
    { seed: 1.1 },
    { seed: maxSeed + 1 },
    { wins: -1 },
    { wins: 0, solo: 1 },
    { solo: -1 },
    { solo: 1.2, wins: 2 },
    { misses: 1.5 },
    { misses: -2 },
    { retry: 0 },
    { tried: 1 },
    { assisted: 'false' },
  ])
    reject({ ...p, marks: [{ ...p.marks[0], ...bad }, ...p.marks.slice(1)] })
  for (const bad of [
    { marks: p.marks.slice(1) },
    { marks: [...p.marks, p.marks[0]] },
    { marks: [null, ...p.marks.slice(1)] },
    { bag: [0, -1, 0] },
    { bag: [1.5, 2, 3] },
    { bag: [1, 2] },
    { bag: [1, '2', 3] },
    { bag: [1000001, 0, 0] },
    { picked: [-1] },
    { picked: [36] },
    { picked: [1, 1] },
    { picked: [200] },
    { picked: [0.5] },
    { picked: Array(201).fill(1) },
    { crafts: [false] },
    { crafts: [false, false, false, false, 0] },
    { worn: [true, false, false, false, false] },
    { worn: [false, false, false, false, 1] },
    { bonus: [false, false, false] },
    { bonus: [0, false, false, false] },
    { position: [0, 0] },
    { position: [0, 0, '0'] },
    { position: [NaN, 0, 1] },
    { position: [100, 0, 0] },
    { position: [0, -100, 0] },
    { day: 1 },
    { best: -1 },
    { best: 0.1 },
    { best: 10000000 },
    { last: -2 },
    { last: 84 },
    { last: 2.1 },
    { builds: p.builds.slice(1) },
    { builds: [...p.builds, []] },
  ])
    reject({ ...p, ...bad })
  for (const bad of [null, 1, [10], [-1], [1.25], ['2'], Array(8).fill(1)])
    reject({ ...p, builds: [...p.builds.slice(1), bad] })
})
