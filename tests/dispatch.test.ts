import { test } from 'node:test'
import { equal, ok, deepEqual } from 'node:assert/strict'
import { schedules, measure, destination } from '../src/dispatch.ts'

test('每张客流图只有一个调度目标，刻度和乘客数相符', () => {
  for (const q of schedules) {
    for (const v of [...q.morning, ...q.afternoon]) {
      ok(v >= 0 && v <= 20)
      equal(v % q.unit, 0)
    }
    const values = q.morning.map((_, i) => measure(q, i))
    equal(values.filter((v) => v === Math.max(...values)).length, 1)
  }
  deepEqual(schedules.map(destination), [0, 1, 2, 2, 1, 0])
})
