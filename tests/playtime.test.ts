import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  clockText,
  defaults,
  emptyUsage,
  minute,
  remaining,
  validLimits,
  validUsage,
} from '../src/playtime.ts'

const start = new Date(2026, 4, 1, 10).getTime()
const at = (mins: number) => start + mins * minute
const fresh = emptyUsage(start)

test('60 minutes per day in three 20-minute trips, with a real break between trips', () => {
  let u = fresh
  for (const t of [0, 30, 60]) {
    u = advance(u, defaults, at(t), at(t + 20))
    const lock = t === 60 ? 'daily' : 'rest'
    assert.equal(remaining(u, defaults, at(t + 20)).lock, lock)
    assert.equal(remaining(advance(u, defaults, null, at(t + 29)), defaults, at(t + 29)).lock, lock)
    u = advance(u, defaults, null, at(t + 30))
    assert.equal(u.session, 0)
  }
  assert.equal(u.today, 60 * minute)
  assert.equal(remaining(u, defaults, at(180)).lock, 'daily')
  assert.equal(advance(u, defaults, null, at(24 * 60)).today, 0)
})

test('a reload, short pause and overlapping tabs do not grant time or double charge', () => {
  let u = advance(fresh, defaults, start, at(10))
  u = advance(u, defaults, at(2), at(12))
  assert.equal(u.today, 12 * minute)
  u = advance(u, defaults, null, at(15))
  assert.equal(u.session, 12 * minute)
  u = advance(u, defaults, at(15), at(24))
  assert.equal(u.lastPlayed, at(23))
  assert.equal(remaining(u, defaults, at(24)).rest, 9 * minute)
  u = advance(u, defaults, null, at(33))
  assert.equal(u.today, 20 * minute)
  assert.equal(u.session, 0)
})

test('daily cap can end a trip early and changing limits preserves all spent time', () => {
  const limits = { daily: 7, session: 12, rest: 5 }
  const u = advance(fresh, limits, start, at(8))
  assert.equal(u.today, 7 * minute)
  assert.equal(remaining(u, limits, at(8)).lock, 'daily')
  assert.equal(remaining(u, { ...limits, daily: 30 }, at(8)).playable, 5 * minute)
  assert.equal(remaining(u, { ...limits, daily: 30, session: 5 }, at(8)).lock, 'rest')
})

test('the local day resets at midnight without resetting a continuous session or an active break', () => {
  const midnight = new Date(2026, 4, 2).getTime()
  const u = advance(fresh, defaults, midnight - 18 * minute, midnight + 3 * minute)
  assert.equal(u.today, 2 * minute)
  assert.equal(u.session, 20 * minute)
  const locked = advance(fresh, defaults, midnight - 25 * minute, midnight - 5 * minute)
  const tomorrow = advance(locked, defaults, null, midnight)
  assert.equal(tomorrow.today, 0)
  assert.equal(remaining(tomorrow, defaults, midnight).rest, 5 * minute)
  assert.equal(remaining(tomorrow, defaults, midnight).lock, 'rest')
})

test('durations, persisted values and display handle boundaries', () => {
  assert.ok(validLimits(defaults))
  for (const v of [-1, NaN, 0, 120.1, 1441]) assert.ok(!validLimits({ ...defaults, daily: v }))
  assert.ok(!validLimits({ ...defaults, rest: 121 }))
  assert.ok(validUsage(fresh))
  for (const v of [null, {}, { ...fresh, session: -1 }, { ...fresh, lastPlayed: '0' }]) assert.ok(!validUsage(v))
  assert.equal(clockText(1), '0:01')
  assert.equal(clockText(60 * minute), '60:00')
})

test('turning the clock back does not freeze metering or refund time', () => {
  const u = advance(fresh, defaults, start, at(9))
  const earlier = advance(u, defaults, null, at(-60))
  const later = advance(earlier, defaults, at(-60), at(-55))
  assert.equal(later.today, 14 * minute)
  assert.equal(later.session, 14 * minute)
})
