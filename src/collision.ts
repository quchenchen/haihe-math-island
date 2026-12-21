// Yard cell (0,0) spans x = 28..29 and z = -1..0, exactly as drawn in roam.ts.
// A footprint just under one block wide leaves one-square doorways usable.
export const playerRadius = 0.47
export type Walker = (x: number, z: number, radius: number) => boolean
type Grid = number[][]
export type Body = { x: number; z: number; height: number; vy: number }

export function support(grid: Grid, x: number, z: number, r = playerRadius) {
  if (x <= 28 - r || x >= 40 + r || z <= -1 - r || z >= 11 + r) return 0
  const x0 = Math.max(0, Math.floor(x - 28 - r)),
    x1 = Math.min(11, Math.floor(x - 28 + r))
  const z0 = Math.max(0, Math.floor(z + 1 - r)),
    z1 = Math.min(11, Math.floor(z + 1 + r))
  let top = 0
  for (let j = z0; j <= z1; j++)
    for (let i = x0; i <= x1; i++) {
      const col = grid[j * 12 + i]
      if (col.length <= top) continue
      const dx = Math.max(0, Math.abs(x - (28.5 + i)) - 0.5)
      const dz = Math.max(0, Math.abs(z - (j - 0.5)) - 0.5)
      if (dx * dx + dz * dz < r * r - 1e-10) top = col.length
    }
  return top
}
export function clear(grid: Grid, walk: Walker, x: number, z: number, feet = 0, r = playerRadius) {
  return walk(x, z, r) && support(grid, x, z, r) <= feet
}

// Divide both time and distance. At a wall only the blocked component stops.
// A rising body may step over a ledge only when both feet have actually cleared it.
export function advance(body: Body, grid: Grid, walk: Walker, dx: number, dz: number, dt: number, r = playerRadius) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.075), Math.ceil(dt * 90))
  const delta = dt / n
  const allow = (x: number, z: number) => clear(grid, walk, x, z, body.height, r)
  for (let k = 0; k < n; k++) {
    if (delta) {
      body.height += body.vy * delta - 8.5 * delta * delta
      body.vy -= 17 * delta
      const floor = support(grid, body.x, body.z, r)
      if (body.height <= floor) {
        body.height = floor
        body.vy = 0
      }
    }
    if (!dx && !dz) continue
    const nextX = body.x + dx / n,
      nextZ = body.z + dz / n
    if (allow(nextX, nextZ)) {
      body.x = nextX
      body.z = nextZ
    } else {
      if (dx && allow(nextX, body.z)) body.x = nextX
      if (dz && allow(body.x, nextZ)) body.z = nextZ
    }
  }
  return body
}

// Search in from the perimeter so a filled-in floor never respawns the player in a sealed courtyard.
export function safeSpawn(grid: Grid, walk: Walker, x: number, z: number, lastFloor = 0) {
  const floor = support(grid, x, z)
  if (walk(x, z, playerRadius) && (!floor || floor === lastFloor)) return { x, z, height: floor }
  if (x < 26 || x > 42 || z < -3 || z > 13) return { x: 0, z: 8, height: 0 }
  let best = { x: 34, z: 12.55, height: 0 },
    score = Infinity
  const queue: number[] = [],
    seen = new Set<number>()
  function add(i: number, j: number) {
    const index = j * 14 + i
    if (i < 0 || i > 13 || j < 0 || j > 13 || seen.has(index)) return
    seen.add(index)
    if (clear(grid, walk, 27.5 + i, -1.5 + j)) queue.push(index)
  }
  for (let i = 0; i < 14; i++) {
    add(i, 0)
    add(i, 13)
    add(0, i)
    add(13, i)
  }
  for (const index of queue) {
    const i = index % 14,
      j = Math.floor(index / 14),
      a = 27.5 + i,
      b = -1.5 + j
    const d = (a - x) ** 2 + (b - z) ** 2
    if (d < score) {
      best = { x: a, z: b, height: 0 }
      score = d
    }
    add(i + 1, j)
    add(i - 1, j)
    add(i, j + 1)
    add(i, j - 1)
  }
  return best
}
