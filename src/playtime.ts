// Minutes in the family settings, milliseconds in the usage ledger.
// Keep both out of the game save: restoring a city must not restore play time.
export type Limits = { daily: number; session: number; rest: number }
export type Usage = { day: number; today: number; session: number; lastPlayed: number }
export const defaults: Limits = { daily: 60, session: 20, rest: 10 }
export const minute = 60_000

export function validLimits(limits: Limits) {
  const valid = (v: number, max: number) => Number.isInteger(v) && v >= 1 && v <= max
  return valid(limits.daily, 1440) && valid(limits.session, 1440) && valid(limits.rest, 120)
}

export function validUsage(value: unknown): value is Usage {
  if (!value || typeof value !== 'object') return false
  const u = value as Usage
  return [u.day, u.today, u.session, u.lastPlayed].every((n) => Number.isSafeInteger(n) && n >= 0)
}

function midnight(at: number) {
  return new Date(at).setHours(0, 0, 0, 0)
}

export function emptyUsage(now: number): Usage {
  return { day: midnight(now), today: 0, session: 0, lastPlayed: 0 }
}

export function remaining(usage: Usage, limits: Limits, now: number) {
  const daily = Math.max(0, limits.daily * minute - usage.today)
  const session = Math.max(0, limits.session * minute - usage.session)
  const rest = Math.max(0, usage.lastPlayed + limits.rest * minute - now)
  const lock: 'daily' | 'rest' | null = daily === 0 ? 'daily' : session === 0 && rest > 0 ? 'rest' : null
  return { daily, session, rest, lock, playable: Math.min(daily, session) }
}

// 'from' is null on first load, after a background interval and while a parent
// or break dialog is open. A late timer callback may charge only up to a limit.
export function advance(prev: Usage, limits: Limits, from: number | null, now: number): Usage {
  const u = { ...prev }
  // Rebase the last active instant on clock rollback without refunding minutes.
  // Allow a little skew between two windows reading the same ledger.
  if (u.lastPlayed > now + 2000) u.lastPlayed = Math.min(now, from ?? now)
  const roll = (at: number) => {
    const day = midnight(at)
    if (day > u.day) {
      u.day = day
      u.today = 0
    }
    if (at - u.lastPlayed >= limits.rest * minute) u.session = 0
  }
  if (from !== null && now > from) {
    // Other visible tabs may already have counted part or all of this interval.
    let start = Math.max(from, u.lastPlayed)
    if (start < now) {
      roll(start)
      const charge = (end: number) => {
        const ms = Math.min(end - start, remaining(u, limits, start).playable)
        if (ms > 0) {
          u.today += ms
          u.session += ms
          u.lastPlayed = start + ms
        }
        return ms === end - start
      }
      // Split at local midnight (not a fixed 24 hours). A continuous session
      // still has a single limit, even if it began on the previous calendar day.
      const nextDay = new Date(start).setHours(24, 0, 0, 0)
      if (now <= nextDay) charge(now)
      else if (charge(nextDay)) {
        start = nextDay
        roll(start)
        charge(now)
      }
    }
  }
  roll(now)
  return u
}

export function clockText(ms: number) {
  const secs = Math.ceil(Math.max(0, ms) / 1000)
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
}
