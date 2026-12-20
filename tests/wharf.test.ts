import { test } from 'node:test'
import assert from 'node:assert/strict'
import { claimWharf, lights, newProgress, validProgress, wharf } from '../src/progress.ts'
import { bridgeOrder, gateOrder, mosaicOrder } from '../src/jobs/wharf.ts'
import { fresh, parseSave } from '../src/save.ts'

test('三角桥的每个整米范围都与三边不等式穷举相同', () => {
  for (let s = 1; s <= 8; s++) {
    const {
      bars: [b, c],
      min,
      max,
      x,
      height,
    } = bridgeOrder(s)
    const allowed = Array.from({ length: 30 }, (_, i) => i + 1).filter((a) => a + b > c && a + c > b && b + c > a)
    assert.equal(allowed[0], min)
    assert.equal(allowed.at(-1), max)
    assert(height >= 1 && height <= 6)
    assert(x === 2 || x === 4 || x === 6)
    if (x === 4) assert.equal((x - 2) ** 2 + height ** 2, (6 - x) ** 2 + height ** 2)
  }
})
test('三道机关门的正确式等价，两个易错式均无等值巧合', () => {
  for (let seed = 1; seed < 140; seed++) {
    const { a, b, c, n, divisor, shipment } = gateOrder(seed)
    assert.equal(a * b + a * c - (n * divisor) / divisor, shipment)
    assert.equal(b + c, 100)
    assert.notEqual((a + b) * c - n, shipment)
    assert.notEqual(a * b + c - n, shipment)
  }
})
test('彩窗每单都有涂色、留白，存档只接受 100 格的合法颜色', () => {
  const p = newProgress()
  for (let seed = 1; seed <= 8; seed++) {
    const { blue, gold, blank } = mosaicOrder(seed)
    assert(blue > 0 && gold > 0 && blank > 0)
    assert.equal(blue + gold + blank, 100)
  }
  const w = wharf(p)
  w.tiles = Array.from({ length: 100 }, (_, i) => (i < 35 ? 1 : i < 55 ? 2 : 0))
  assert.equal(claimWharf(p, 3), 5)
  assert.equal(claimWharf(p, 3), 1)
  assert.equal(claimWharf(p, 6), 0)
  assert.equal(lights(p).some(Boolean), false)
  assert.equal(
    p.marks.some((m) => m.solo),
    false,
  )
  assert.deepEqual(parseSave(JSON.stringify({ ...fresh(), adventure: p }))?.adventure, p)
  w.tiles[3] = 3
  assert(!validProgress(p))
  w.tiles.pop()
  w.tiles[3] = 1
  assert(!validProgress(p))
  w.tiles = []
  w.clears[1] = -1
  assert(!validProgress(p))
})

import { nextTrip, win } from '../src/progress.ts'
test('小猫带路推荐新任务、未掌握的迁移题，最多带两次复习', () => {
  const p = newProgress()
  assert.deepEqual(nextTrip(p), [0])
  win(p, 0)
  assert.deepEqual(nextTrip(p), [3, 2])
  win(p, 2)
  assert.deepEqual(nextTrip(p), [3])
  for (const i of [8, 33, 49, 70]) {
    p.marks[i].retry = true
    p.marks[i].misses = i
  }
  assert.deepEqual(nextTrip(p), [70, 49, 3])
  for (let i = 0; i < 84; i++) win(p, i)
  const next = nextTrip(p)
  assert.equal(next.length, 3)
  assert.equal(new Set(next.map((n) => Math.floor(n / 3))).size, 3)
})
