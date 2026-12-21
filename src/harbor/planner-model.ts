// Every cell of a blueprint is an actual column in the existing 12×12 voxel yard.
// Strings are material IDs from ground to roof. Coordinates refer to the top left
// of the rotated footprint, so turning a blueprint never changes old saves.
export const plans = {
  pier: {
    name: '码头',
    needs: 0,
    home: 69,
    tint: '#a9e3ed',
    tip: '最右边是河岸，栈桥要伸到最右一列。',
    rows: [
      ['224', '2', '22'],
      ['22', '2', '224'],
    ],
  },
  store: {
    name: '粮仓',
    needs: 0,
    home: 67,
    tint: '#ffe09a',
    tip: '紧挨码头，卸下的粮食才能直接入仓。',
    rows: [
      ['0204', '0204'],
      ['224', '224'],
    ],
  },
  cafe: {
    name: '早点铺',
    needs: 0,
    home: 65,
    tint: '#ffb7a1',
    tip: '紧挨能收货的粮仓，就能开张卖早点。',
    rows: [
      ['0511', '0011'],
      ['021', '241'],
    ],
  },
  garden: {
    name: '花园',
    needs: 0,
    home: 30,
    tint: '#cae987',
    tip: '在旁边留出一块长 3 格、宽 2 格的地，方便建客栈。',
    rows: [['236', '36']],
  },
  inn: {
    name: '客栈',
    needs: 0,
    home: 42,
    tint: '#a7e6cd',
    tip: '紧挨花园、又能照到灯光，晚上也能接待客人。',
    rows: [
      ['0507', '05077', '0507'],
      ['0507', '02477', '0507'],
    ],
  },
  beacon: {
    name: '灯塔',
    needs: 1,
    home: 57,
    tint: '#ffe988',
    tip: '灯光能照 3 格。横着和竖着走的格数要相加，不能斜走。',
    rows: [['0101091']],
  },
  firework: {
    name: '烟花台',
    needs: 3,
    home: 58,
    tint: '#d8c1ff',
    tip: '让一座灯塔同时照到烟花台和码头，再开通两条航线。',
    rows: [['22889', '2286']],
  },
}
export type Kind = keyof typeof plans
export type District = { kind: Kind; at: number; turn: number; lit?: boolean }
export const kinds = Object.keys(plans) as Kind[]
export const routes = ['早点船', '赏花夜游', '海河烟花节']
const side = 12
const index = (x: number, y: number) => y * side + x
const col = (i: number) => i % side
const row = (i: number) => Math.floor(i / side)
const layouts = new Map<string, string[][]>()

export function layout(kind: Kind, turn: number) {
  const key = kind + turn
  const cached = layouts.get(key)
  if (cached) return cached
  let rows = plans[kind].rows
  for (let r = 0; r < turn; r++) {
    rows = rows[0].map((_, x) => rows.map((line) => line[x]).reverse())
  }
  layouts.set(key, rows)
  return rows
}

export function bounds(d: District) {
  const rows = layout(d.kind, d.turn)
  return { x: col(d.at), y: row(d.at), w: rows[0].length, h: rows.length }
}

export function cells(d: District) {
  return layout(d.kind, d.turn).flatMap((line, y) =>
    line.map((stack, x) => ({ i: d.at + index(x, y), blocks: stack.split('').map(Number) })),
  )
}

export function isOccupied(districts: readonly District[] | undefined, i: number) {
  return !!districts?.some((d) => {
    const { x, y, w, h } = bounds(d)
    return col(i) >= x && col(i) < x + w && row(i) >= y && row(i) < y + h
  })
}

export function clampSite(d: District) {
  const { x, y, w, h } = bounds(d)
  return { ...d, at: index(Math.min(x, side - w), Math.min(y, side - h)) }
}

function siteError(d: District) {
  const { x, y, w, h } = bounds(d)
  if (x + w > side || y + h > side) return '超出工地啦，往里挪一点。'
  if (d.kind === 'pier' && x + w !== side) return '码头得贴着东岸。试试点最右边一列。'
  return ''
}

export function validDistricts(input: unknown, grid: number[][], mastered = 34): boolean {
  if (!Array.isArray(input) || input.length > 144 || !Array.isArray(grid) || grid.length !== 144) return false
  const seen = new Set<number>()
  for (const entry of input) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const d = entry as District
    if (
      !kinds.includes(d.kind) ||
      (d.lit !== undefined && typeof d.lit !== 'boolean') ||
      !Number.isInteger(d.at) ||
      d.at < 0 ||
      d.at >= 144 ||
      !Number.isInteger(d.turn) ||
      d.turn < 0 ||
      d.turn > 3 ||
      plans[d.kind].needs > mastered ||
      siteError(d)
    )
      return false
    for (const { i, blocks } of cells(d)) {
      const stack = grid[i]
      if (
        seen.has(i) ||
        !Array.isArray(stack) ||
        stack.length !== blocks.length ||
        !blocks.every((b, n) => stack[n] === b)
      )
        return false
      seen.add(i)
    }
  }
  return true
}

// Distance between the nearest pair of cells, not the two anchors or centers.
export function distance(a: District, b: District) {
  const p = bounds(a),
    q = bounds(b)
  return Math.max(0, q.x - p.x - p.w + 1, p.x - q.x - q.w + 1) + Math.max(0, q.y - p.y - p.h + 1, p.y - q.y - q.h + 1)
}

export function services(ds: District[]) {
  const find = (kind: Kind) => ds.filter((d) => d.kind === kind)
  const near = (a: District, bs: District[], r = 1) => bs.some((b) => distance(a, b) <= r)
  const piers = find('pier'),
    gardens = find('garden'),
    towers = find('beacon')
  const stocked = find('store').filter((s) => near(s, piers))
  const open = find('cafe').filter((s) => near(s, stocked))
  const flowers = find('inn').filter((s) => near(s, gardens))
  const lit = flowers.filter((s) => near(s, towers, 3))
  const harborLights = towers.filter((s) => near(s, piers, 3))
  const ready = find('firework').filter((s) => near(s, harborLights, 3))
  const rockets = open.length && lit.length ? ready : []
  const completed = (...groups: District[][]) => groups.filter((g) => g.length > 0).length
  const steps = [completed(piers, stocked, open), completed(gardens, flowers, lit), completed(open, lit, rockets)]
  const next: Kind[] = [
    !piers.length ? 'pier' : !stocked.length ? 'store' : 'cafe',
    !gardens.length ? 'garden' : !flowers.length ? 'inn' : 'beacon',
  ]
  next.push(!open.length ? next[0] : !lit.length ? next[1] : !harborLights.length ? 'beacon' : 'firework')
  return { steps, next, stocked, open, flowers, lit, harborLights, ready, rockets }
}

export function fits(d: District, grid: number[][], replace?: District) {
  const error = siteError(d)
  if (error) return error
  for (const { i } of cells(d)) {
    if (grid[i].length && !(replace && isOccupied([replace], i))) return '这块地有作品了。换一块空地，或点「选址」。'
  }
  return ''
}

// Scan all legal sites and both footprints. Prioritize actual connections,
// then clear space for future partners, with a deterministic tie-breaker.
export function recommend(kind: Kind, grid: number[][], districts: District[], replace?: District, turn?: number) {
  const all = districts.filter((d) => d !== replace)
  const pref = plans[kind].home
  const sites: { d: District; score: number }[] = []
  for (const t of turn === undefined ? [0, 1] : [turn]) {
    for (let at = 0; at < 144; at++) {
      const d: District = { kind, at, turn: t }
      if (fits(d, grid, replace)) continue
      const s = services([...all, d])
      const value =
        40 * (s.open.length + s.lit.length + s.rockets.length) +
        8 * (s.stocked.length + s.flowers.length + s.ready.length) +
        s.harborLights.length
      const away = Math.abs(col(at) - col(pref)) + Math.abs(row(at) - row(pref))
      const same = replace && replace.at === at && replace.turn === t && replace.kind === kind
      sites.push({ d, score: value * 1000 - away * 10 - t - (same ? 1e6 : 0) })
    }
  }
  return sites.sort((a, b) => b.score - a.score).map((s) => s.d)
}

// Validate before touching either array. In particular, unlike a regular
// placement, moving or replacing a building can reuse its own footprint.
export function construct(
  grid: number[][],
  districts: District[],
  capacity: number,
  mastered: number,
  next?: District,
  old?: District,
) {
  if (old && !districts.includes(old)) return false
  if (!old && (!next || districts.length >= capacity)) return false
  if (!validDistricts(districts, grid, mastered)) return false
  if (
    next &&
    (!kinds.includes(next.kind) ||
      !Number.isInteger(next.at) ||
      next.at < 0 ||
      next.at >= 144 ||
      !Number.isInteger(next.turn) ||
      next.turn < 0 ||
      next.turn > 3 ||
      plans[next.kind].needs > mastered ||
      fits(next, grid, old))
  )
    return false
  if (old) {
    for (const { i } of cells(old)) grid[i] = []
    districts.splice(districts.indexOf(old), 1)
  }
  if (next) {
    for (const { i, blocks } of cells(next)) grid[i] = blocks
    const building: District = { kind: next.kind, at: next.at, turn: next.turn }
    if (old?.kind === next.kind && old.lit) building.lit = true
    districts.push(building)
  }
  return true
}

// Optional town-planning problems reuse the same island. They reward actual
// layouts and stop counting when a needed service moves out of the zone.
export const challenges = ['南岸早市', '一灯两店', '紧凑灯会']
export const zones = [
  { x: 0, y: 8 },
  { x: 0, y: 0 },
  { x: 6, y: 7 },
]
export function inZone(d: District, route: number) {
  const z = zones[route]
  return col(d.at) >= z.x && row(d.at) >= z.y
}
export function challengesFor(ds: District[]) {
  const south = services(ds.filter((d) => inZone(d, 0)))
  const compact = services(ds.filter((d) => inZone(d, 2)))
  const gardens = ds.filter((d) => d.kind === 'garden')
  const inns = ds.filter((d) => d.kind === 'inn')
  const towers = ds.filter((d) => d.kind === 'beacon')
  let twins = gardens.length ? 1 : 0
  for (const garden of gardens) {
    const nearby = inns.filter((d) => distance(garden, d) === 1)
    if (nearby.length < 2) continue
    twins = 2
    if (towers.some((tower) => nearby.filter((inn) => distance(inn, tower) <= 3).length >= 2)) {
      twins = 3
      break
    }
  }
  const next: Kind[] = [south.next[0], twins === 0 ? 'garden' : twins === 1 ? 'inn' : 'beacon', compact.next[2]]
  return { steps: [south.steps[0], twins, compact.steps[2]], next }
}
