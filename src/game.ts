/** All counts are people, in the order 直沽、棉三、金茂. Only the display uses unit. */
export type Triple = [number, number, number]

export type Trip = {
  title: string
  waiting: Triple
  seats: number
  limit: number
  unit: number
}

export const TRIPS: Trip[] = [
  { title: '十个座位', waiting: [12, 18, 8], seats: 10, limit: 10, unit: 2 },
  { title: '多出两座', waiting: [12, 18, 8], seats: 12, limit: 10, unit: 2 },
  { title: '午后换班', waiting: [16, 14, 10], seats: 10, limit: 10, unit: 2 },
  { title: '半格乘客', waiting: [13, 9, 17], seats: 10, limit: 10, unit: 2 },
  { title: '三站同忙', waiting: [13, 13, 13], seats: 10, limit: 10, unit: 2 },
  { title: '换块新牌', waiting: [15, 20, 10], seats: 10, limit: 15, unit: 5 },
]

const docks = ['直沽', '棉三', '金茂'] as const
type Dock = 0 | 1 | 2

function counts(at: (i: Dock) => number): Triple {
  return [at(0), at(1), at(2)]
}

function total([a, b, c]: Triple): number {
  return a + b + c
}

function largest([a, b, c]: Triple): Dock {
  if (a >= b && a >= c) return 0
  return b >= c ? 1 : 2
}

export function inspect(trip: Trip, boarded: Triple) {
  const remaining = counts((i) => trip.waiting[i] - boarded[i])
  const excess = counts((i) => Math.max(0, remaining[i] - trip.limit))
  const free = trip.seats - total(boarded)
  const valid =
    boarded.length === 3 &&
    free >= 0 &&
    boarded.every((n) => Number.isSafeInteger(n) && n >= 0) &&
    remaining.every((n) => n >= 0)
  const solved = valid && free === 0 && total(excess) === 0
  return { remaining, free, excess, solved, valid }
}

/** Apply the whole move or none of it. Keep the previous plan intact for undo. */
export function change(trip: Trip, boarded: Triple, index: number, delta: number): Triple {
  if (index !== 0 && index !== 1 && index !== 2) return boarded
  if (!Number.isSafeInteger(delta) || delta === 0 || !inspect(trip, boarded).valid) return boarded
  const next: Triple = [...boarded]
  next[index] += delta
  return inspect(trip, next).valid ? next : boarded
}

/** Give one useful next move at a time. No route order or preferred final plan. */
export function hint(trip: Trip, boarded: Triple, depth: number): string {
  const { remaining, free, excess, solved, valid } = inspect(trip, boarded)
  if (!valid) return '人数对不上了，重新安排这一趟吧。'
  if (solved) return '大家坐好了，岸上也不挤了。摇铃出发吧！'

  const need = total(excess)
  if (need > free) {
    // Only return passengers whose original dock can take them without going over.
    const canReturn = counts((i) => Math.min(boarded[i], Math.max(0, trip.limit - remaining[i])))
    const from = largest(canReturn)
    const back = Math.min(canReturn[from], need - free)
    if (back === 0) return '座位太少了，换一趟船试试吧。'
    if (depth <= 1) {
      if (free === 0) return `船坐满了，${docks[largest(excess)]}还多了 ${Math.max(...excess)} 人。`
      return `至少还要接 ${need} 人，船上只剩 ${free} 个空座。`
    }
    if (depth === 2) return `${docks[from]}岸上有 ${remaining[from]} 人，能让几人先回去？`
    return `先让${docks[from]}的 ${back} 人回到原来的码头，腾出座位。`
  }
  if (need > 0) {
    const to = largest(excess)
    if (depth <= 1) return `看看${docks[to]}的候船牌，岸上还有 ${remaining[to]} 人。`
    if (depth === 2) return `${docks[to]}有 ${remaining[to]} 人，最多留 ${trip.limit} 人，至少得接几人？`
    return `试着从${docks[to]}接 ${excess[to]} 人，让岸上刚好剩 ${trip.limit} 人。`
  }

  if (depth <= 1) return '三个码头都不挤了，船上坐满了吗？'
  if (depth === 2) return `还空着 ${free} 个座位，你想去哪儿接人？`
  const to = largest(remaining)
  return `比如，再从${docks[to]}接 ${Math.min(free, remaining[to])} 人。你也可以换个码头。`
}
