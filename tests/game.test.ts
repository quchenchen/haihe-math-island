import { test } from 'node:test'
import { deepStrictEqual, equal, match, notStrictEqual, ok, strictEqual } from 'node:assert/strict'
import { change, hint, inspect, TRIPS, type Triple } from '../src/game.ts'

const [first, bigger, noon, half, tied, fives] = TRIPS

test('十个座位：棉三接满船，仍要给直沽腾出两座', () => {
  const full: Triple = [0, 10, 0]
  deepStrictEqual(inspect(first, full), {
    remaining: [12, 8, 8],
    free: 0,
    excess: [2, 0, 0],
    solved: false,
    valid: true,
  })
  match(hint(first, full, 1), /直沽.*2 人/)
  match(hint(first, full, 2), /棉三.*8 人/)
  match(hint(first, full, 3), /棉三.*2 人.*回/)

  const leaveRoom = change(first, full, 1, -2)
  const finish = change(first, leaveRoom, 0, 2)
  deepStrictEqual(full, [0, 10, 0])
  deepStrictEqual(leaveRoom, [0, 8, 0])
  deepStrictEqual(inspect(first, finish), {
    remaining: [10, 10, 8],
    free: 0,
    excess: [0, 0, 0],
    solved: true,
    valid: true,
  })
  match(hint(first, finish, 3), /出发/)
})

test('可分次接人，调换顺序后结果相同', () => {
  const empty: Triple = [0, 0, 0]
  const a = change(first, change(first, empty, 0, 2), 1, 8)
  let b = change(first, empty, 1, 3)
  b = change(first, b, 0, 2)
  b = change(first, b, 1, 5)
  deepStrictEqual(a, b)
  notStrictEqual(a, empty)
  deepStrictEqual(empty, [0, 0, 0])
})

test('十二座：岸上已达标仍要坐满，额外座位可自由分配', () => {
  const plan: Triple = [2, 8, 0]
  equal(inspect(bigger, plan).solved, false)
  match(hint(bigger, plan, 2), /2 个座位/)
  for (const route of [
    [2, 8, 2],
    [4, 8, 0],
    [2, 10, 0],
    [3, 8, 1],
  ] as Triple[]) {
    ok(inspect(bigger, route).solved)
  }
})

test('不可拆分一次操作，不能超载、跨站退人、造出半个人', () => {
  const plan: Triple = [1, 0, 0]
  for (const [i, delta] of [
    [1, 10],
    [2, 9],
    [0, -2],
    [1, -1],
    [0, 0],
    [3, 1],
    [-1, 1],
    [1.5, 1],
    [0, NaN],
    [0, Infinity],
    [0, 0.5],
  ]) {
    strictEqual(change(first, plan, i, delta), plan)
  }
  deepStrictEqual(change(first, plan, 2, 8), [1, 0, 8])
  deepStrictEqual(change(first, plan, 0, -1), [0, 0, 0])
  for (const invalid of [
    [2, 9, 0],
    [2, 9, -1],
    [0, 0, 9],
    [2.5, 7.5, 0],
    [NaN, 8, 0],
    [Infinity, 0, 0],
  ] as Triple[]) {
    const status = inspect(first, invalid)
    equal(status.valid, false)
    equal(status.solved, false)
  }
})

test('人数牌刻度与每次上下船的人数无关', () => {
  ok(inspect(noon, [6, 4, 0]).solved)
  equal(half.unit, 2)
  deepStrictEqual(inspect(half, [1, 0, 0]).remaining, [12, 9, 17])
  ok(inspect(half, [3, 0, 7]).solved)
  ok(inspect(tied, [3, 4, 3]).solved)
  equal(fives.unit, 5)
  ok(inspect(fives, [1, 8, 1]).solved)
  deepStrictEqual(inspect(fives, [1, 8, 1]).remaining, [14, 12, 9])
})

test('提示区分还有空位和需要退人的情况，多退的人数不超过需要', () => {
  match(hint(first, [0, 0, 0], 2), /18 人.*10 人/)
  match(hint(first, [0, 0, 0], 3), /棉三.*8 人/)
  match(hint(first, [0, 9, 0], 1), /2 人.*1 个空座/)
  match(hint(first, [0, 9, 0], 3), /棉三.*1 人.*回/)
  match(hint(bigger, [0, 11, 1], 3), /棉三.*2 人.*回/)
})

test('穷举六趟的全部上船方案，按各站上限和满座条件独立核算', () => {
  const solutionCounts = TRIPS.map((trip) => {
    ok(trip.seats <= 12 && trip.waiting.every((n) => n <= 20))
    let solutions = 0
    const [x, y, z] = trip.waiting
    for (let a = 0; a <= x; a++) {
      for (let b = 0; b <= y; b++) {
        for (let c = 0; c <= z; c++) {
          const plan: Triple = [a, b, c]
          const result = inspect(trip, plan)
          const allowed = a + b + c <= trip.seats
          const winner = a + b + c === trip.seats && Math.max(x - a, y - b, z - c) <= trip.limit
          equal(result.valid, allowed)
          equal(result.solved, winner)
          if (winner) solutions++
          if (allowed && !winner) {
            const help = [1, 2, 3].map((depth) => hint(trip, plan, depth))
            equal(new Set(help).size, 3)
            ok(help.every((line) => line.length > 0 && !/[\r\n]|NaN|undefined/.test(line)))
          }
        }
      }
    }
    return solutions
  })
  deepStrictEqual(solutionCounts, [1, 6, 1, 1, 3, 21])
})
