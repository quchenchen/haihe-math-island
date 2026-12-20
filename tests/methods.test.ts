import test from 'node:test'
import assert from 'node:assert/strict'
import { book, tasks, stations, activities, charts } from '../src/methods/catalog.ts'
import { bankMethods, cargoMethods } from '../src/methods/numbers.ts'
import { lightMethods, farmMethods } from '../src/methods/geometry.ts'
import { shopMethods, portMethods } from '../src/methods/life.ts'
import { sideMethods, ferryMethods, activityMethods, chartMethods } from '../src/methods/island.ts'
import { newProgress, sizes, offsets } from '../src/progress.ts'
import { TRIPS } from '../src/game.ts'
import { schedules, destination } from '../src/dispatch.ts'

test('every handbook entry has a distinct strategy, three steps, a worked example and a transfer question', () => {
  assert.equal(book.length, 110)
  const fields = ['name', 'observe', 'solve', 'check', 'example', 'reflect']
  for (const [i, card] of book.entries()) {
    assert.deepEqual(Object.keys(card).sort(), [...fields].sort())
    for (const [key, body] of Object.entries(card)) {
      const label = 'entry ' + i + ' ' + key
      assert.equal(typeof body, 'string', label)
      assert.ok(body.trim().length > 0, label)
      assert.doesNotMatch(body, /<[^>]*>|undefined|NaN|\{\{|TODO/, label)
    }
    assert.match(card.reflect, /？$/)
    assert.equal(new Set(Object.values(card)).size, 6, card.name)
  }
  for (const k of ['name', 'solve', 'example'] as const)
    assert.equal(new Set(book.map((card) => card[k])).size, book.length, 'duplicate ' + k)
})

test('six station groups and stages keep their save slots and the ten side quests start after slot 83', () => {
  const chapters = [bankMethods, lightMethods, cargoMethods, shopMethods, farmMethods, portMethods]
  const progress = newProgress()
  assert.equal(stations.length, 6)
  assert.equal(progress.marks.length, 84)
  for (const [s, chapter] of chapters.entries()) {
    assert.equal(chapter.length, sizes[s] * 3)
    assert.equal(stations[s], chapter)
    for (let group = 0; group < sizes[s]; group++)
      for (let stage = 0; stage < 3; stage++) {
        const within = group * 3 + stage
        const id = offsets[s] + within
        assert.ok(progress.marks[id])
        assert.equal(tasks[id], chapter[within])
        assert.equal(book[id], chapter[within])
      }
  }
  assert.equal(tasks.length, 94)
  assert.equal(sideMethods.length, 10)
  const clues = [/纸/, /北方/, /脚/, /用掉/, /积木/, /红线/, /饼/, /小格/, /船/, /第三边/]
  for (const [k, clue] of clues.entries()) {
    assert.equal(tasks[84 + k], sideMethods[k])
    assert.equal(book[84 + k], sideMethods[k])
    assert.match(sideMethods[k].observe, clue)
  }
})

test('the six voyages and six passenger charts retain distinct strategies in the correct order', () => {
  assert.equal(ferryMethods.length, TRIPS.length)
  assert.equal(ferryMethods.length, 6)
  for (const [i, clue] of [/上限/, /剩余/, /差额/, /半格/, /乘站数/, /每格人数/].entries()) {
    assert.equal(book[94 + i], ferryMethods[i])
    assert.match(Object.values(ferryMethods[i]).join(''), clue)
  }
  const expected = [
    chartMethods.rise,
    chartMethods.afternoon,
    chartMethods.sum,
    chartMethods.sameTop,
    chartMethods.direction,
    chartMethods.combinedBars,
  ]
  assert.equal(charts.length, 6)
  assert.equal(charts.length, schedules.length)
  assert.deepEqual(
    schedules.map((q) => q.kind),
    ['rise', 'afternoon', 'sum', 'rise', 'rise', 'sum'],
  )
  assert.deepEqual(schedules.map(destination), [0, 1, 2, 2, 1, 0])
  expected.forEach((card, i) => {
    assert.equal(charts[i], card)
    assert.equal(book[100 + i], card)
  })
  assert.equal(new Set(schedules[3].afternoon).size, 2)
  assert.ok(schedules[4].morning.some((n, i) => n > schedules[4].afternoon[i]))
  assert.notEqual(schedules[5].afternoon.indexOf(Math.max(...schedules[5].afternoon)), destination(schedules[5]))
})

test('the four non-scored guides stay outside both the adventure and voyage answer sets', () => {
  assert.deepEqual(
    activities.map((a) => a.label),
    ['背包合成', '海边工地', '星环追逐赛', '我的船屋'],
  )
  for (const [i, id] of ['bag', 'yard', 'race', 'house'].entries()) {
    assert.equal(activities[i].card, activityMethods[id])
    assert.equal(book[106 + i], activities[i].card)
    assert.ok(!tasks.includes(activities[i].card))
    assert.ok(!charts.includes(activities[i].card))
    assert.ok(!ferryMethods.includes(activities[i].card))
  }
})
