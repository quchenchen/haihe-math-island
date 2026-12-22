import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buddyNames, featherCount, rewardGoal, unlocked } from '../src/daily/rewards.ts'
import { assist, cards, deliver, newDaily, required, validDaily } from '../src/daily/route.ts'

function collection(n: number) {
  const d = newDaily()
  d.buddy = 0
  d.feathers = cards.flatMap((c, i) => (c.optional ? [] : [i])).slice(0, n)
  return d
}
const optional = cards.findIndex((c) => c.optional)

test('两种变式都独立完成才领羽，提示后可重试，之后再错也不扣回或重复发放', () => {
  const d = newDaily()
  for (const v of [0, 1, 1]) assert.equal(deliver(d, 0, v).feather, false)
  assist(d.marks[0], 2, false)
  assert.equal(deliver(d, 0, 2).feather, false)
  assert.equal(unlocked(d, 1), false)
  assert.equal(deliver(d, 0, 2).feather, true)
  d.buddy = 1
  assist(d.marks[0], 1, true)
  assert.ok(validDaily(d))
  assert.ok(unlocked(d, 1))
  for (const v of [1, 1, 2]) assert.equal(deliver(d, 0, v).feather, false)
  assert.deepEqual(d.feathers, [0])
})

test('星羽达到 1、3、8、15 根时解锁前四位伙伴，可以不带伙伴', () => {
  const d = collection(0)
  assert.equal(buddyNames.length, 7)
  assert.ok(unlocked(d, 0))
  for (const invalid of [-1, 7, 2.1, NaN, Infinity]) assert.equal(unlocked(d, invalid), false)
  for (const [i, n] of [1, 3, 8, 15].entries()) {
    assert.equal(unlocked(collection(n - 1), i + 1), false)
    assert.equal(unlocked(collection(n), i + 1), true)
    assert.ok(rewardGoal(collection(n - 1)).includes('1 根星羽'))
    assert.ok(rewardGoal(collection(n - 1)).includes(buddyNames[i + 1]))
  }
})

test('同题不能重复计羽，答错复练保留已得的羽毛与伙伴', () => {
  const d = collection(1)
  d.feathers.push(0, 0, -1, 999)
  d.marks[0].retry = true
  assert.equal(featherCount(d), 1)
  assert.ok(unlocked(d, 1))
  assert.ok(!unlocked(d, 2))
  d.buddy = 1
  assert.match(rewardGoal(d), /纸飞机同行.*2 根星羽.*星星水母/)
})

test('选做题即时送爆米花精灵，选做星羽不能顶替必做星羽', () => {
  const d = collection(0)
  assert.ok(!unlocked(d, 6))
  d.marks[optional].won = true
  assert.ok(unlocked(d, 6))
  assert.equal(featherCount(d), 0)
  d.feathers = [optional]
  assert.ok(unlocked(d, 1))
  d.feathers.push(...collection(required - 1).feathers)
  assert.equal(featherCount(d), required)
  assert.equal(featherCount(d, true), required - 1)
  assert.ok(!unlocked(d, 5))
  assert.match(rewardGoal(d), /1 根必做星羽.*彩虹飞龙/)
})

test('只做必做题也能获得飞龙，全部收集后显示完成', () => {
  const d = collection(required)
  assert.ok(unlocked(d, 5))
  assert.ok(!unlocked(d, 6))
  assert.match(rewardGoal(d), /通过选做题.*爆米花精灵/)
  d.marks[optional].won = true
  assert.match(rewardGoal(d), /六位伙伴都到齐/)
})
