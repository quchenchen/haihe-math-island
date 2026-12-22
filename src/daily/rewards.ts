import type { DailyLog } from './route.ts'

// The final mark is the optional cinema puzzle.
const required = (d: DailyLog) => d.marks.length - 1

export const buddyNames = ['不带伙伴', '纸飞机', '星星水母', '小火箭', '云鲸', '彩虹飞龙', '爆米花精灵']
const targets = [0, 1, 3, 8, 15]

// A feather belongs to a puzzle, not an attempt. A later miss puts the
// puzzle back on the practice list without taking its feather away.
export function featherCount(d: DailyLog, requiredOnly = false) {
  const earned = new Set(d.feathers)
  return d.marks.reduce((sum, _, i) => sum + Number(earned.has(i) && (!requiredOnly || i < required(d))), 0)
}

export function unlocked(d: DailyLog, id: number): boolean {
  if (!Number.isInteger(id) || id < 0 || id >= buddyNames.length) return false
  if (id === 0) return true
  if (id === 6) return d.marks[required(d)]?.won === true
  if (id === 5) return featherCount(d, true) === required(d)
  return featherCount(d) >= targets[id]
}

export function requirement(d: DailyLog, id: number) {
  if (id === 6) return '通过选做题'
  if (id === 5) return `必做星羽 ${featherCount(d, true)}/${required(d)}`
  return `集齐 ${targets[id]} 根星羽`
}

export function rewardGoal(d: DailyLog): string {
  const available = buddyNames.filter((_, i) => i > 0 && unlocked(d, i)).length
  const active = d.buddy && unlocked(d, d.buddy)
  const prefix = active ? buddyNames[d.buddy] + '同行 · ' : available ? `可选 ${available} 位伙伴 · ` : ''
  const count = featherCount(d)
  for (let id = 1; id < targets.length; id++) {
    const need = targets[id] - count
    if (need > 0) return prefix + `再集 ${need} 根星羽，遇见${buddyNames[id]}`
  }
  const remaining = required(d) - featherCount(d, true)
  if (remaining > 0) return prefix + `再集 ${remaining} 根必做星羽，遇见彩虹飞龙`
  if (!unlocked(d, 6)) return prefix + '通过选做题，遇见爆米花精灵'
  return prefix + '六位伙伴都到齐啦！'
}
