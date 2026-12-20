import { test } from 'node:test'
import { deepEqual, equal, match, ok } from 'node:assert/strict'
import { mirror, mirrorPlan, mirrorResult } from '../src/jobs/mirror.ts'

test('海河建筑师按格线反射，四个建筑各有八种平移要求', () => {
  const variants = new Set<string>()
  for (let seed = 1; seed <= 32; seed++) {
    const plan = mirrorPlan(seed),
      quiz = mirror(seed)
    equal(quiz.title, '海河建筑师')
    equal(plan.tiles.length, 48)
    deepEqual(plan, mirrorPlan(seed + 32))
    const painted = new Set<number>()
    for (let row = 0; row < 6; row++)
      for (let x = 0; x < 4; x++) {
        const left = row * 8 + x,
          right = row * 8 + 7 - x
        equal(plan.tiles[left], plan.tiles[right])
        if (plan.tiles[left] !== '.') painted.add(right)
      }
    ok(painted.size >= 8 && painted.size < 24)
    variants.add([plan.name, plan.dx, plan.dy].join(','))
    equal(Math.abs(plan.dx) + Math.abs(plan.dy), plan.distance)
    ok(plan.dx === 0 || plan.dy === 0)
    equal(mirrorResult(plan, painted, plan.dx, plan.dy), true)
    match(String(mirrorResult(plan, painted, 0, 0)), /平移/)
    for (let x = -2; x <= 2; x++)
      for (let y = -2; y <= 2; y++) {
        equal(mirrorResult(plan, painted, x, y) === true, plan.dx === x && plan.dy === y)
        for (let id = 0; id < 48; id++) {
          if (plan.tiles[id] === '.') continue
          const col = (id % 8) + 2 + x,
            row = Math.floor(id / 8) + 2 + y
          ok(col >= 0 && col < 12 && row >= 0 && row < 10)
        }
      }
    for (let row = 0; row < 6; row++)
      for (let x = 4; x < 8; x++) {
        const id = row * 8 + x,
          changed = new Set(painted)
        if (changed.has(id)) changed.delete(id)
        else changed.add(id)
        match(String(mirrorResult(plan, changed, plan.dx, plan.dy)), new RegExp('第 ' + (row + 1) + ' 行'))
      }
  }
  equal(variants.size, 32)
})
test('补对后还须平移，错边、多放、空白都不能通过', () => {
  const plan = mirrorPlan(1)
  equal(plan.name, '海河双塔桥')
  equal(plan.dx, 2)
  equal(plan.dy, 0)
  const blocks = new Set([6, 14, 21, 22, 23, 28, 30, 36, 37, 38, 39, 46])
  equal(mirrorResult(plan, blocks, 2, 0), true)
  equal(typeof mirrorResult(plan, new Set(), 2, 0), 'string')
  for (const invalid of [0, 48, -1, 4.5])
    equal(typeof mirrorResult(plan, new Set([...blocks, invalid]), 2, 0), 'string')
})
