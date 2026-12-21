import { test } from 'node:test'
import { deepEqual, equal, notEqual, ok, match } from 'node:assert/strict'
import {
  numberJob,
  abacusDigits,
  gateDigits,
  shipment,
  palletPlans,
  giftOrder,
  estimateOrder,
} from '../src/harbor/number.ts'

test('19 个造城工单各有首建、验收与连续换数，重开同一单不会换题', () => {
  const names = new Set<string>()
  for (let g = 0; g < 19; g++)
    for (const s of [0, 1]) {
      for (let seed = 1; seed <= 120; seed++) {
        const j = numberJob(g, s, seed)
        names.add(j.title)
        equal(typeof j.mount, 'function')
        equal(j.why, numberJob(g, s, seed).why)
        notEqual(j.why, numberJob(g, s, seed + 1).why)
        notEqual(j.hints[0], j.hints[1])
        for (const t of [j.prompt, ...j.hints, j.why]) ok(t.length > 0 && !/undefined|NaN|Infinity|个个/.test(t), t)
      }
    }
  equal(names.size, 38)
})
test('算盘每档一颗上珠、四颗下珠。方框数字逐项穷举两个条件', () => {
  for (let seed = 1; seed <= 200; seed++)
    for (const s of [0, 1]) {
      const rods = abacusDigits(seed, s)
      equal(rods.length, 8)
      ok(rods.includes(0) && rods.some((n) => n >= 5) && rods.every((n) => Number.isInteger(n) && n >= 0 && n <= 9))
      const { base, end, limit, want, allowed } = gateDigits(s, seed)
      const solution = []
      for (let i = 0; i < 10; i++) {
        const n = Number('' + base + i + String(end).padStart(3, '0'))
        if (n >= 10000 * want - 5000 && n < 10000 * want + 5000 && (s ? n < limit : n > limit)) solution.push(i)
      }
      deepEqual(allowed, solution)
      ok(solution.length >= 2 && solution.length <= 4)
    }
})
test('竖式保留零，比较装箱覆盖大于、等于、小于', () => {
  const signs = new Set<number>()
  for (let seed = 1; seed <= 100; seed++)
    for (const s of [0, 1]) {
      for (const zero of [false, true]) {
        const { x, y, ones, tens, product } = shipment(zero, s, seed)
        equal(ones, x * (y % 10))
        equal(tens, x * Math.floor(y / 10) * 10)
        equal(product, x * y)
        if (zero) {
          match(String(x), s ? /0$/ : /^.0.$/)
          if (!s) equal(ones, 0)
        }
      }
      const {
        before: [a, b],
        after: [c, d],
        mult,
        divide,
      } = palletPlans(s, seed)
      equal(a * (s ? 1 : mult), c * (s ? mult : 1))
      equal(b * (s ? divide : 1), d * (s ? 1 : divide))
      signs.add(Math.sign(a * b - c * d))
    }
  equal(signs.size, 3)
})
test('估算方向给出严格预算保证。买赠的最少付款件数用独立枚举复核', () => {
  for (let seed = 1; seed <= 200; seed++)
    for (const s of [0, 1]) {
      const { price, budget, qty, bound, rounded } = estimateOrder(s, seed)
      equal(rounded % 10, 0)
      ok(s ? budget < bound && bound < price * qty : price * qty < bound && bound < budget)
      const { batch, bonus, paid, need, groups } = giftOrder(s, seed)
      let minimum = 0
      while (minimum + Math.floor(minimum / batch) * bonus < need) minimum++
      equal(paid, minimum)
      equal(groups, Math.floor(paid / batch))
      equal(need, paid + groups * bonus)
    }
})
