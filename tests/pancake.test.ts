import { test } from 'node:test'
import { deepEqual, equal, match, ok } from 'node:assert/strict'
import { kitchen, pancake } from '../src/jobs/pancake.ts'

type Game = ReturnType<typeof kitchen>

function cook(game: Game, ...faces: number[]) {
  for (const face of faces) equal(game.choose(face), '')
  equal(game.bake(), true)
}

test('第一单三张饼可交叉换饼，三轮九分钟。换锅位和先烙反面也算数', () => {
  for (const steps of [
    [
      [0, 2],
      [1, 4],
      [3, 5],
    ],
    [
      [5, 1],
      [3, 4],
      [0, 2],
    ],
    [
      [4, 2],
      [0, 3],
      [5, 1],
    ],
  ]) {
    const game = kitchen(1)
    equal(game.view().count, 3)
    equal(game.view().minutes, 3)
    for (const [i, round] of steps.entries()) {
      equal(typeof game.check(), 'string')
      cook(game, ...round)
      equal(game.view().elapsed, (i + 1) * 3)
    }
    equal(game.view().ready, true)
    equal(game.view().elapsed, 9)
    deepEqual(game.view().rounds, steps)
    equal(game.check(), true)
    equal(game.check(), true, '重复判定不会再计时间')
  }
  const task = pancake(1)
  equal(task.title, '煎饼小掌柜')
  match(task.why, /6 面.*2 面.*3 轮.*9 分钟/)
})

test('选择与反选不耗时，拒绝空锅、超载、同一张的两面和已经熟的面', () => {
  const game = kitchen(1)
  equal(game.bake(), false)
  equal(game.undo(), false)
  for (const invalid of [-1, 6, 1.5, NaN, Infinity]) ok(game.choose(invalid))
  equal(game.choose(0), '')
  match(game.choose(1), /同时烙两面/)
  deepEqual(game.view().selected, [0])
  equal(game.choose(0), '')
  deepEqual(game.view().selected, [])
  equal(game.choose(1), '')
  equal(game.choose(3), '')
  match(game.choose(4), /放满/)
  equal(game.view().elapsed, 0)
  deepEqual(game.view().selected, [1, 3])
  match(String(game.check()), /烙一轮/)
  equal(game.bake(), true)
  match(game.choose(3), /已经熟/)
  equal(game.bake(), false)
  deepEqual(game.view().cooked, [1, 3])
  equal(game.view().elapsed, 3)
})

test('不能把一张饼独自留到最后。用四轮做完提示浪费的锅位，撤销后可重排', () => {
  const game = kitchen(1)
  cook(game, 0, 2)
  cook(game, 1, 3)
  equal(game.view().stranded, true)
  match(String(game.check()), /早点上锅/)
  cook(game, 4)
  match(String(game.check()), /最后一面/)
  cook(game, 5)
  equal(game.view().elapsed, 12)
  equal(game.view().ready, true)
  match(String(game.check()), /第 3 轮.*空位/)
  for (let n = 3; n >= 1; n--) {
    equal(game.undo(), true)
    equal(game.view().elapsed, n * 3)
  }
  deepEqual(game.view().cooked, [0, 2])
  cook(game, 1, 4)
  cook(game, 3, 5)
  equal(game.check(), true)
  equal(game.view().elapsed, 9)
})

test('撤销一轮时清空待烙选择，快照与其他订单互不影响', () => {
  const game = kitchen(2)
  cook(game, 0, 5)
  game.choose(7)
  const prior = game.view()
  prior.rounds[0].push(4)
  prior.selected.length = 0
  deepEqual(game.view().rounds, [[0, 5]])
  deepEqual(game.view().selected, [7])
  equal(game.undo(), true)
  deepEqual(game.view(), kitchen(2).view())
})

// Independently search all reachable sets of cooked faces. Edges are legal rounds:
// one free face, or two free faces belonging to different cakes.
function shortest(count: number) {
  const goal = (1 << (count * 2)) - 1
  const reached = new Map([[0, 0]])
  const queue = [0]
  for (let head = 0; head < queue.length; head++) {
    const mask = queue[head],
      depth = reached.get(mask)!
    if (mask === goal) return depth
    function add(next: number) {
      if (reached.has(next)) return
      reached.set(next, depth + 1)
      queue.push(next)
    }
    for (let i = 0; i < count * 2; i++) {
      if (mask & (1 << i)) continue
      add(mask | (1 << i))
      for (let j = i + 1; j < count * 2; j++) {
        if (mask & (1 << j) || i >> 1 === j >> 1) continue
        add(mask | (1 << i) | (1 << j))
      }
    }
  }
  throw Error('没有可行排法')
}

test('逐一搜索三至六张饼的最短排法，十二种份数与时间搭配均能达到最优', () => {
  const limits = new Map([3, 4, 5, 6].map((count) => [count, shortest(count)]))
  const variants = new Set<string>()
  for (let seed = 1; seed <= 12; seed++) {
    const game = kitchen(seed)
    const { count, minutes } = game.view()
    variants.add(count + '×' + minutes)
    const best = limits.get(count)!
    // Rotate all the cakes. This construction differs from grouping the even orders into pairs.
    for (let i = 0; i < count; i++) cook(game, 2 * i, 2 * ((i + 1) % count) + 1)
    equal(game.view().rounds.length, best)
    equal(game.view().elapsed, best * minutes)
    equal(game.check(), true)
    const task = pancake(seed)
    ok(task.why.includes(best * minutes + ' 分钟'))
    ok(task.prompt.includes(count + ' 张饼'))
    equal(new Set(task.hints).size, 2)
    const slow = kitchen(seed)
    for (let i = 0; i < 2 * count; i++) cook(slow, i)
    equal(slow.view().ready, true)
    equal(typeof slow.check(), 'string')
  }
  equal(variants.size, 12)
})
