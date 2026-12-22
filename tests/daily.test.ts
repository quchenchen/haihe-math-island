import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makers } from '../src/daily/catalog.ts'
import {
  assist,
  cards,
  complete,
  deliver,
  dueList,
  focusIsland,
  delivered,
  nextLetter,
  runTotal,
  rerun,
  islandDone,
  localDay,
  mastered,
  newDaily,
  required,
  routes,
  stages,
  validDaily,
} from '../src/daily/route.ts'
import {
  groves,
  landmarkZ,
  lanes,
  nearbyPost,
  nearestSite,
  posts,
  sites,
  skyGround,
  skyWalk,
  targetPost,
} from '../src/daily/sky-map.ts'
import { newProgress, validProgress } from '../src/progress.ts'
import { fresh, parseSave } from '../src/save.ts'

const today = localDay(new Date(2026, 11, 31))
const radius = 0.47

test('存档索引固定，8 岛 32 封信逐一对应题库，每题的原题和两道变式都有提示、步骤和另一种方法', () => {
  const ids = [
    'f1a c1 f1b f3a',
    'f2 c3 c4 d1',
    'k1a f3b c2 k2a',
    'f6 f9 c6 d2',
    'k1b f8 k2b f10',
    'f5 f7 w1 c5',
    'k2c w2 w4a w4b',
    'k2d f4 w3 extra',
  ]
    .join(' ')
    .split(' ')
  assert.equal(routes.length, 8)
  assert.deepEqual(
    cards.map((c) => c.id),
    ids,
  )
  assert.deepEqual(Object.keys(makers).sort(), [...ids].sort())
  assert.equal(required, 31)
  assert.deepEqual(
    routes.flatMap((_, island) => stages(island)),
    Array.from({ length: 31 }, (_, i) => i),
  )
  for (const [i, card] of cards.entries()) {
    assert.equal(card.island, Math.floor(i / 4))
    assert.equal(card.step, i % 4)
    assert.equal(card.optional, card.id === 'extra')
    assert.ok(card.label.trim() && card.source.trim())
    for (const v of [0, 1, 2]) {
      const q = makers[card.id](v)
      const ref = card.id + ' v' + v
      assert.equal(typeof q.mount, 'function', ref)
      assert.equal(q.hints.length, 2, ref)
      assert.ok(q.steps.length >= 2 && q.steps.length <= 4, ref)
      for (const text of [q.title, q.prompt, q.strategy, q.why, q.alternate, ...q.steps, ...q.hints]) {
        assert.ok(text.trim(), ref)
        assert.doesNotMatch(text, /undefined|NaN|Infinity/, ref)
      }
    }
  }
})

test('一趟走完全卷，跨岛不等隔天，离开数日也续接首个未完成的必做关', () => {
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59, 59)), today)
  assert.equal(localDay(new Date(2027, 0, 1, 0, 0, 0)), today + 1)
  const d = newDaily(today)
  assert.equal(rerun(d), false)
  for (const i of [...stages(2), ...stages(0).slice(1)]) deliver(d, i, 0, today)
  assert.equal(focusIsland(d), 0)
  deliver(d, 0, 0, today)
  assert.equal(focusIsland(d), 1)
  assert.equal(nextLetter(d), 4)
  assert.equal(nextLetter(d, 10), 12)
  assert.equal(nextLetter(d, 30), 4)
  for (const i of stages(1)) deliver(d, i, 0, today + 30)
  assert.equal(focusIsland(d), 3)
  assert.equal(nextLetter(d), 12)
  assert.equal(runTotal(d), 12)
})

test('原题串成一轮，同一天能连通八岛；重闯只清这一轮，复练不跳过原题', () => {
  const d = newDaily(today)
  for (let i = 0; i < required; i++) {
    assert.equal(nextLetter(d), i)
    assert.equal(focusIsland(d), cards[i].island)
    deliver(d, i, 0, today)
    assert.equal(runTotal(d), i + 1)
  }
  assert.equal(nextLetter(d), -1)
  assert.equal(delivered(d, 31), false)
  deliver(d, 0, 1, today)
  deliver(d, 0, 2, today)
  d.buddy = 1
  const first = structuredClone(d)
  delete first.run
  assert.ok(validDaily(first))
  assert.equal(runTotal(first), required)
  assert.ok(rerun(d, today + 1))
  assert.equal(runTotal(d), 0)
  assert.equal(islandDone(d, 0), false)
  assert.ok(complete(d, 0))
  assert.deepEqual(d.marks, first.marks)
  assert.deepEqual(d.feathers, [0])
  assert.equal(d.buddy, 1)
  deliver(d, 0, 1, today + 1)
  assert.equal(nextLetter(d), 0)
  for (let i = 0; i < required; i++) {
    const { first, stamp } = deliver(d, i, 0, today + 1)
    assert.equal(first || stamp, false)
  }
  assert.equal(runTotal(d), required)
  assert.ok(validDaily(d))
})

test('原题独立通过后隔天复练，第一道变式独立完成后隔两天再练，掌握后不反复催练', () => {
  const d = newDaily(today)
  const m = d.marks[0]
  assert.throws(() => deliver(d, 0, 1, today), /原题/)
  assert.deepEqual(d, newDaily(today))
  deliver(d, 0, 0, today)
  assert.equal(m.next, 1)
  assert.deepEqual(dueList(d, today), [])
  assert.deepEqual(dueList(d, today + 1), [0])
  deliver(d, 0, 0, today + 1)
  assert.deepEqual(dueList(d, today + 1), [0], '重做原题不能拖延回信')
  deliver(d, 0, m.next, today + 1)
  assert.equal(m.next, 2)
  assert.deepEqual(dueList(d, today + 2), [])
  assert.deepEqual(dueList(d, today + 3), [0])
  deliver(d, 0, m.next, today + 3)
  assert.ok(mastered(m))
  assert.deepEqual(dueList(d, today + 365), [])
})

test('看提示和答错按版本分别记忆，切回原题、退出重进都不能把求助记录洗成独立完成', () => {
  const d = newDaily(today)
  const m = d.marks[0]
  assist(m, 0, false, today)
  assert.equal(m.misses, 0)
  assert.deepEqual(dueList(d, today), [0])
  assert.equal(deliver(d, 0, 0, today).clean, false)
  assert.deepEqual(dueList(d, today), [0])
  assist(m, 1, true, today)
  assist(m, 1, false, today)
  assert.equal(m.misses, 1)
  assert.equal(deliver(d, 0, 0, today).clean, true)
  const restored = parseSave(JSON.stringify({ ...fresh(), adventure: { ...newProgress(), daily: d } }))?.adventure
    ?.daily
  assert.ok(restored)
  assert.deepEqual(restored, d)
  assert.equal(deliver(restored, 0, 1, today + 1).clean, false)
  assert.equal(restored.marks[0].solo, 0)
  assert.deepEqual(dueList(restored, today + 1), [0])
  assert.equal(deliver(restored, 0, 2, today + 1).clean, true)
  assert.equal(restored.marks[0].solo, 2)
  assert.equal(restored.marks[0].next, 1)
  assert.equal(mastered(restored.marks[0]), false)
  assert.deepEqual(dueList(restored, today + 1), [])
  assert.equal(deliver(restored, 0, 1, today + 3).clean, true)
  assert.ok(mastered(restored.marks[0]))
})

test('错题优先于到期变式，同类按失误数、到期日和原顺序排，不更改原档', () => {
  const d = newDaily(today)
  for (const i of [1, 3, 5]) deliver(d, i, 0, today)
  deliver(d, 4, 0, today - 1)
  assist(d.marks[1], 1, false, today)
  for (const i of [9, 6, 7, 7]) assist(d.marks[i], 0, true, today)
  const before = structuredClone(d)
  assert.deepEqual(dueList(d, today), [7, 6, 9, 1, 4])
  assert.deepEqual(dueList(d, today + 1), [7, 6, 9, 1, 4, 3, 5])
  assert.deepEqual(d, before)
})

test('每岛最后一封必做信才发一次邮票，重做和选做不重复计奖，全卷通过后保留选做入口', () => {
  const d = newDaily(today)
  for (const island of routes.keys()) {
    const order = stages(island).reverse()
    for (const [step, i] of order.entries()) {
      assert.equal(complete(d, island), false)
      const result = deliver(d, i, 0, today)
      assert.equal(result.first, true)
      assert.equal(result.stamp, step === order.length - 1)
      for (const v of [0, 1, 2]) {
        const replay = deliver(d, i, v, today)
        assert.equal(replay.first, false)
        assert.equal(replay.stamp, false)
      }
    }
    assert.ok(complete(d, island))
  }
  assert.equal(d.marks[31].won, false)
  assert.equal(focusIsland(d), 7)
  assist(d.marks[18], 2, true, today)
  assert.equal(focusIsland(d), 7)
  assert.equal(deliver(d, 31, 0, today).stamp, false)
  assert.equal(deliver(d, 31, 0, today).first, false)
  assert.deepEqual(dueList(d, today + 1), [18, 31])
})

test('旧冒险档无需每日记录，新增邮路、伙伴和桥上位置可随备份一起恢复，落在空中的坐标被拒绝', () => {
  const p = newProgress()
  p.builds[6] = [1, 8, 3]
  p.bag = [8, 3, 5]
  const restore = () => parseSave(JSON.stringify({ ...fresh(), adventure: p }))?.adventure
  assert.deepEqual(restore(), p)
  p.daily = newDaily(today)
  for (const v of [0, 1, 2]) deliver(p.daily, 5, v, today)
  p.daily.buddy = 1
  for (const { x, z } of [...sites, ...lanes]) {
    p.position = [x, z, 0.45]
    assert.deepEqual(restore(), p)
  }
  p.position = [sites[0].x, lanes.find((l) => !l.alongX)!.z, 0]
  assert.equal(validProgress(p), false)
  assert.equal(restore(), undefined)
})

test('坏档不能越界、跳过原题、伪造重复星羽或装备未解锁的伙伴', () => {
  const d = newDaily(today)
  deliver(d, 0, 0, today)
  assert.ok(validDaily(d))
  const corrupt = [
    null,
    {},
    { ...d, date: -1 },
    { ...d, run: [0, 0] },
    { ...d, run: [1] },
    { ...d, run: [32] },
    { ...d, run: '0' },
    { ...d, marks: d.marks.slice(1) },
    { ...d, buddy: 1 },
    { ...d, buddy: 6 },
    { ...d, feathers: [0, 0] },
    { ...d, feathers: [1] },
    { ...d, feathers: [32] },
    { ...d, feathers: [-1] },
    ...[
      null,
      { won: 0 },
      { retry: 1 },
      { misses: 0.5 },
      { misses: 1000001 },
      { aided: 8 },
      { next: 0 },
      { solo: 4 },
      { won: false, solo: 1 },
      { due: -1 },
    ].map((change) => ({
      ...d,
      marks: [change && { ...d.marks[0], ...change }, ...d.marks.slice(1)],
    })),
  ]
  for (const [i, daily] of corrupt.entries()) {
    assert.equal(validDaily(daily), false, '坏档 ' + i)
    assert.equal(parseSave(JSON.stringify({ ...fresh(), adventure: { ...newProgress(), daily } })), null, '坏档 ' + i)
  }
})

test('十座桥连通上下两排八座岛，含两端接缝均可步行，人物半径不能跨出桥边', () => {
  assert.equal(sites.length, 8)
  assert.equal(lanes.length, 10)
  const links = lanes.map(({ x, z, alongX }) => {
    const point = (along: number, side = 0): [number, number] =>
      alongX ? [x + along, z + side] : [x + side, z + along]
    for (let offset = -9; offset <= 9; offset += 0.125) {
      for (const side of [-1.5, 0, 1.5]) {
        const [u, v] = point(offset, side)
        assert.ok(skyWalk(u, v, radius), '断桥 ' + [u, v])
      }
    }
    for (const side of [-1.7, 1.7]) {
      assert.ok(skyGround(...point(0, side)))
      assert.equal(skyWalk(...point(0, side), radius), false)
    }
    return [nearestSite(...point(-9)), nearestSite(...point(9))].sort().join('-')
  })
  assert.deepEqual(links.sort(), ['0-1', '0-7', '1-2', '1-6', '2-3', '2-5', '3-4', '4-5', '5-6', '6-7'])
})

test('地标、树木与每个信箱都阻挡人物，信箱前能站立读信，目标指向下一封未完成信件', () => {
  const d = newDaily(today)
  assert.equal(nearestSite(0, 0), -1)
  assert.equal(nearbyPost(0, 0), -1)
  assert.equal(skyWalk(0, 0, radius), false)
  for (const [island, { x, z }] of sites.entries()) {
    assert.equal(nearestSite(x, z), island)
    assert.equal(nearbyPost(x, z), -1)
    assert.ok(skyWalk(x, z, radius))
    assert.equal(skyWalk(x, z + landmarkZ, radius), false)
    for (const sign of [-1, 1]) {
      assert.equal(skyWalk(x + sign * 3.8, z + landmarkZ, radius), false)
      assert.ok(skyWalk(x + sign * 4.1, z + landmarkZ, radius))
      assert.equal(skyWalk(x, z + landmarkZ + sign * 2.8, radius), false)
      assert.ok(skyWalk(x, z + landmarkZ + sign * 3.1, radius))
    }
    for (const [a, b] of groves) assert.equal(skyWalk(x + a, z + b, radius), false)
    assert.equal(targetPost(undefined, island), island * 4)
    for (const [step, [a, b]] of posts.entries()) {
      const i = island * 4 + step
      assert.equal(targetPost(d, island), i)
      assert.equal(skyWalk(x + a, z + b, radius), false)
      assert.equal(skyWalk(x + a, z + b + 0.8, radius), false)
      assert.ok(skyWalk(x + a, z + b + 1.2, radius))
      assert.equal(nearbyPost(x + a, z + b + 1.2), i)
      deliver(d, i, 0, today)
    }
    assert.equal(targetPost(d, island), island * 4)
  }
})
