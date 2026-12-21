import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, parseSave } from '../src/save.ts'
import { newProgress } from '../src/progress.ts'
import {
  newLog,
  finish,
  validLog,
  totals,
  markHelp,
  recommend,
  lesson,
  topics,
  starts,
  pennants,
} from '../src/harbor/learning.ts'
import { orderJob, orderMethod } from '../src/harbor/orders.ts'
import { voyage, cargoChart } from '../src/harbor/survey.ts'
import { construct, kinds, cells, type District } from '../src/harbor/planner-model.ts'
import { manifest, supplyJob } from '../src/harbor/supply.ts'

test('七个板块 34 项各有首建和验收，思路、示例、反思与变式一一对应', () => {
  assert.equal(new Set(topics).size, 34)
  assert.deepEqual(
    starts.slice(1).map((x, i) => x - starts[i]),
    [7, 5, 6, 6, 6, 1, 3],
  )
  for (const id of topics.keys()) {
    const first = orderJob(id, 0, 1),
      other = orderJob(id, 1, 2)
    assert.notEqual(first.title + first.prompt + first.why, other.title + other.prompt + other.why, topics[id])
    for (const stage of [0, 1])
      for (let seed = 1; seed < 80; seed++) {
        const job = orderJob(id, stage, seed),
          method = orderMethod(id, job)
        assert.equal(job.hints.length, 2)
        for (const s of [job.title, job.prompt, job.why, ...Object.values(method)]) {
          assert.ok(s && !/undefined|NaN|Infinity/.test(s), topics[id] + ':' + seed)
        }
      }
  }
})
test('隔两项独立验收。看提示、答错、改单、重复练习都不能代替独立过关', () => {
  const log = newLog(),
    card = log.cards[33]
  assert.equal(totals(log).capacity, 1)
  markHelp(card, 'assisted')
  assert.equal(finish(log, 33).earned, 1)
  assert.ok(!card.solo && card.retry)
  assert.notEqual(recommend(log), 33)
  finish(log, 0)
  assert.equal(recommend(log), 33)
  assert.equal(finish(log, 33).earned, 0)
  assert.ok(card.solo && !card.retry)
  for (let i = 0; i < 8; i++) {
    finish(log, 1)
    finish(log, 33)
  }
  assert.equal(lesson(card).waiting, 1)
  finish(log, 2)
  assert.equal(lesson(card).stage, 1)
  markHelp(card, 'failed')
  assert.ok(!finish(log, 33).seal)
  assert.equal(lesson(card).waiting, 2)
  finish(log, 1)
  finish(log, 2)
  assert.ok(finish(log, 33).seal)
  const { capacity: prizes, mastered: prior } = totals(log)
  markHelp(card, 'assisted')
  assert.equal(totals(log).mastered, prior - 1)
  assert.equal(totals(log).unlocked, prior)
  finish(log, 33)
  finish(log, 2)
  finish(log, 1)
  assert.equal(finish(log, 33).earned, 0)
  assert.equal(totals(log).capacity, prizes) // no repeated reward on reconfirmation
  assert.ok(validLog(log))
})
test('按推荐路线可集齐 7 面金旗，继续刷题不增加名额', () => {
  const l = newLog()
  for (let i = 0; i < 125; i++) {
    const id = recommend(l)
    assert.ok(!lesson(l.cards[id]).waiting)
    finish(l, id)
    assert.ok(validLog(l))
  }
  assert.deepEqual(totals(l), { done: 34, unlocked: 34, mastered: 34, retry: 0, capacity: 69 })
  assert.deepEqual(pennants(l), Array(7).fill(2))
})
test('不同方向按向量独立计算，每一步不越界、不换行穿墙、可点击且可返回', () => {
  const delta = [
    [0, -1],
    [1, -1],
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
  ]
  for (const stage of [0, 1]) {
    const seen = new Set()
    for (let seed = 1; seed <= 64; seed++) {
      const { heading, nextHeading, back, a, b } = voyage(stage, seed)
      seen.add(heading)
      const [dx, dy] = delta[heading],
        n = stage ? 1 : 2
      const x = 2 + n * dx,
        y = 2 + n * dy
      const xx = x + delta[nextHeading][0],
        yy = y + delta[nextHeading][1]
      assert.ok([x, y, xx, yy].every((v) => v >= 0 && v < 5))
      assert.equal(a, y * 5 + x)
      assert.equal(b, yy * 5 + xx)
      assert.equal(new Set([a, b, 12]).size, 3)
      assert.equal(delta[back][0] + dx, 0)
      assert.equal(delta[back][1] + dy, 0)
    }
    assert.equal(seen.size, 8)
  }
})
test('每张复式图都只有一个正确派船站，按实际数量独立复核', () => {
  for (const stage of [0, 1])
    for (let seed = 1; seed < 150; seed++) {
      const { unit, data, winner, scores, missing, field } = cargoChart(stage, seed)
      const totals = data.map(([a, b]) => b * unit + (stage ? 1 : -1) * a * unit)
      assert.equal(Math.max(...totals), scores[winner] * unit)
      assert.equal(totals.filter((x) => x === Math.max(...totals)).length, 1)
      assert.ok(data[missing][field] > 0 && data[missing][field] <= 6)
    }
})
test('照实楼备料，七张图纸旋转后算量一致，买赠符合最小支出', () => {
  for (const kind of kinds)
    for (const turn of [0, 1, 2, 3])
      for (const stage of [0, 1])
        for (let seed = 1; seed < 16; seed++) {
          const d = { at: 0, turn, kind }
          const a = manifest(d, stage, seed)
          assert.equal(a.count, cells(d).flatMap((x) => x.blocks).length * a.per)
          assert.equal(a.amount - a.saved, a.count * (a.price - a.reduction) - a.coupon)
          assert.equal(
            a.paid,
            Array.from({ length: a.count + 1 }, (_, i) => i).find((x) => x + Math.floor(x / a.buy) >= a.count),
          )
          assert.ok(supplyJob(d, stage, seed).why.includes(String(a.count)))
        }
})
test('旧存档可读。缺少记录、解锁和实楼不匹配、重复计入间隔等坏数据一律拒绝', () => {
  const p = newProgress(),
    s = { ...fresh(), adventure: p }
  p.builds[55] = [3, 1, 2]
  const read = () => parseSave(JSON.stringify(s))
  assert.deepEqual(read(), s)
  const log = newLog(),
    districts: District[] = []
  p.harbor = { log, districts }
  assert.ok(construct(p.builds, districts, 1, 0, { kind: 'store', turn: 0, at: 0 }))
  districts[0].lit = true
  finish(log, 33)
  assert.deepEqual(read(), s)
  log.cards[33].between = [1, 2]
  assert.equal(read(), null)
  log.cards[33].between = []
  p.builds[0].pop()
  assert.equal(read(), null)
  p.builds[0].push(4)
  assert.deepEqual(read(), s)
  p.harbor.log.cards.pop()
  assert.equal(read(), null)
})
