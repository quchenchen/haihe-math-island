import { test } from 'node:test'
import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { TRIPS } from '../src/game.ts'
import { fresh, load, parseSave, save, type Save } from '../src/save.ts'

// Keep each simulated browser isolated, including hosts without localStorage.
function withStorage(storage: PropertyDescriptor, check: () => void) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...storage })
  try {
    check()
  } finally {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
}

test('新航程的小屋朝前开门，各列和每趟计划可以独立修改', () => {
  const state = fresh()
  equal(state.plans.length, TRIPS.length)
  equal(state.selected, -1)
  equal(state.blocks.length, 49)
  equal(new Set(state.blocks).size, 49)
  equal(new Set(state.plans).size, TRIPS.length)
  deepStrictEqual(state.blocks[4 * 7 + 3], [])
  ok(state.blocks[4 * 7 + 2].includes(0))
  ok(state.blocks[4 * 7 + 4].includes(1))
  state.plans[0][1]++
  state.blocks[0].push(9)
  equal(fresh().plans[0][1], 0)
  deepStrictEqual(fresh().blocks[0], [])
})

test('有效备份可恢复最大层高、全部材料、提示记录和重玩的未完成计划', () => {
  const data = fresh()
  data.current = TRIPS.length - 1
  data.selected = 2
  data.sound = false
  data.blocks[0] = [0, 1, 2, 3, 4]
  data.blocks[48] = [5, 6, 7, 8, 9]
  data.completed[0] = true
  data.independent[0] = true
  data.helped[2] = true
  data.plans[0] = [1, 1, 1]
  data.plans[1] = [2, 8, 2]
  deepStrictEqual(parseSave(JSON.stringify(data, null, 2)), data)
  deepStrictEqual(parseSave(JSON.stringify({ ...data, unused: 42 })), data)
})

test('拒绝截断、字段缺失、类型错误和越界的数据', () => {
  for (const text of ['', '{', 'null', '[]', '42', '"test"', '{}']) equal(parseSave(text), null)
  const sample = fresh()
  for (const field of Object.keys(sample)) {
    const copy: Record<string, unknown> = { ...sample }
    delete copy[field]
    equal(parseSave(JSON.stringify(copy)), null)
  }
  for (const bad of [
    { current: -1 },
    { current: TRIPS.length },
    { current: 1.5 },
    { current: '1' },
    { selected: -2 },
    { selected: 3 },
    { selected: 0.2 },
    { selected: '0' },
    { sound: 'true' },
    { completed: [] },
    { helped: [null, ...sample.helped.slice(1)] },
    { independent: [true, ...sample.independent.slice(1)] },
    { independent: [1, ...sample.independent.slice(1)] },
    { plans: sample.plans.slice(1) },
    { plans: null },
    { blocks: [] },
    { blocks: sample.blocks.slice(1) },
    { blocks: [...sample.blocks, []] },
  ])
    equal(parseSave(JSON.stringify({ ...sample, ...bad })), null)
})

test('每个码头的人数、船的容量和每列的材料都必须合法', () => {
  const data = fresh()
  for (const bad of [
    null,
    [],
    [1, 2],
    [0, 0, 0, 0],
    [0, -1, 1],
    [2, 8, 2],
    [0, 0, 9],
    [0, 1.5, 2],
    ['1', 1, 0],
    [0, null, 0],
    [0, false, 0],
  ]) {
    equal(parseSave(JSON.stringify({ ...data, plans: [bad, ...data.plans.slice(1)] })), null)
  }
  for (const column of [0, null, ['1'], [10], [-1], [0.2], [false], [0, 1, 2, 3, 4, 5]]) {
    equal(parseSave(JSON.stringify({ ...data, blocks: [...data.blocks.slice(1), column] })), null)
  }
})

test('保存后重新加载可恢复完整进度，错误数据不会覆盖原存档', () => {
  const store = new Map<string, string>()
  withStorage(
    {
      value: {
        getItem(key: string) {
          return store.get(key) ?? null
        },
        setItem(key: string, json: string) {
          store.set(key, json)
        },
      },
    },
    () => {
      deepStrictEqual(load(), fresh())
      const data: Save = fresh()
      data.current = 1
      data.selected = 0
      data.plans[1] = [2, 8, 1]
      data.blocks[0] = [1, 2]
      equal(save(data), true)
      equal(store.size, 1)
      const copy = load()
      deepStrictEqual(copy, data)
      copy.blocks[0].push(900)
      equal(save(copy), false)
      deepStrictEqual(load(), data)
      store.forEach((_, key) => store.set(key, 'corrupt'))
      deepStrictEqual(load(), fresh())
    },
  )
})

test('浏览器拒绝本地存储或空间不足时，仍能开始新游戏并报告保存失败', () => {
  withStorage(
    {
      get() {
        throw new Error('Blocked')
      },
    },
    () => {
      deepStrictEqual(load(), fresh())
      equal(save(fresh()), false)
    },
  )
  withStorage(
    {
      value: {
        setItem() {
          throw new Error('Quota exceeded')
        },
      },
    },
    () => {
      equal(save(fresh()), false)
    },
  )
})
