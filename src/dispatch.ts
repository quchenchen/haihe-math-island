import type { Triple } from './game.ts'

export type Dispatch = {
  morning: Triple
  afternoon: Triple
  unit: number
  kind: 'rise' | 'sum' | 'afternoon'
}

// Question 24 inspired the compare-two-series mechanic. The passenger counts are fictional.
export const schedules: Dispatch[] = [
  { morning: [12, 18, 8], afternoon: [16, 14, 10], unit: 2, kind: 'rise' },
  { morning: [15, 5, 10], afternoon: [10, 20, 15], unit: 5, kind: 'afternoon' },
  { morning: [8, 14, 16], afternoon: [18, 12, 14], unit: 2, kind: 'sum' },
  { morning: [10, 20, 5], afternoon: [15, 10, 15], unit: 5, kind: 'rise' },
  { morning: [16, 8, 14], afternoon: [10, 16, 18], unit: 2, kind: 'rise' },
  { morning: [15, 10, 5], afternoon: [15, 10, 20], unit: 5, kind: 'sum' },
]
export const orders = {
  rise: '哪一站下午比上午增加的人数最多？',
  sum: '上午和下午合起来，哪一站的乘客最多？',
  afternoon: '只看下午，哪一站等船的人最多？',
}
export function measure(q: Dispatch, i: number) {
  const am = q.morning[i],
    pm = q.afternoon[i]
  if (q.kind === 'rise') return pm - am
  if (q.kind === 'sum') return pm + am
  return pm
}
export function explain(q: Dispatch, i: number) {
  const pm = q.afternoon[i]
  const n = measure(q, i)
  if (q.kind === 'rise') return n >= 0 ? '增加了 ' + n + ' 人' : '少了 ' + -n + ' 人'
  if (q.kind === 'sum') return '一共有 ' + n + ' 人'
  return '下午有 ' + pm + ' 人'
}
export function destination(q: Dispatch) {
  const values = [0, 1, 2].map((i) => measure(q, i))
  return values.indexOf(Math.max(...values))
}
