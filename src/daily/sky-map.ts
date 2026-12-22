import { delivered, cards, routes, type DailyLog } from './route.ts'

// A separate stretch of sky west of the old island, far beyond its fog.
// The top row goes west, the bottom row east. Four cross-links make shortcuts.
export const spacing = 38
export const half = 13
export const sites = routes.map((_, i) => ({
  x: -320 + spacing * (i < 4 ? i : 7 - i),
  z: i < 4 ? 46 : 8,
}))
export const lanes = [
  ...[0, 1, 2, 7, 6, 5].map((i) => ({ x: sites[i].x + spacing / 2, z: sites[i].z + 5, alongX: true })),
  ...sites.slice(0, 4).map((s) => ({ x: s.x + 8, z: s.z - spacing / 2, alongX: false })),
]
export const posts = [
  [-3.9, 2.2],
  [-8.5, -4.6],
  [5.5, -5.5],
  [4.4, 2.2],
]
export const groves = [
  [-10, -10],
  [-6, 9],
  [10, 9],
  [10, -8],
  [-6.5, -8.6],
]
export const landmarkZ = -4.6
export const skyColors = [0xe7a573, 0x83d9b9, 0x98d455, 0xe6c289, 0xb3d79e, 0x84d194, 0xeec36e, 0xb9b0dd]
export const skyZone = (x: number) => x < -180
export function nearestSite(x: number, z: number) {
  if (!skyZone(x)) return -1
  const col = Math.min(3, Math.max(0, Math.round((x - sites[0].x) / spacing)))
  return z > 27 ? col : 7 - col
}
export function skyGround(x: number, z: number, r = 0) {
  const s = sites[nearestSite(x, z)]
  if (!s) return false
  const u = Math.abs(x - s.x),
    v = Math.abs(z - s.z)
  if (Math.max(u, v) <= half - r && u + v <= 23 - r * 1.42) return true
  // Extend each navigable strip into the island so radius checks don't leave a seam.
  return lanes.some((l) => Math.abs(l.x - x) <= (l.alongX ? 7 : 2 - r) && Math.abs(l.z - z) <= (l.alongX ? 2 - r : 7))
}
export function skyWalk(x: number, z: number, r: number) {
  if (!skyGround(x, z, r)) return false
  const s = sites[nearestSite(x, z)],
    a = x - s.x,
    b = z - s.z
  if (Math.abs(a) <= 3.5 + r && Math.abs(b - landmarkZ) <= 2.45 + r) return false
  for (const [u, v] of groves) if (Math.abs(a - u) < 0.36 + r && Math.abs(b - v) < 0.36 + r) return false
  for (const [u, v] of posts) if (Math.abs(a - u) < 0.52 + r && Math.abs(b - v) < 0.46 + r) return false
  return true
}
export function targetPost(d: DailyLog | undefined, island: number) {
  const i = cards.findIndex((c, i) => c.island === island && (!d || !delivered(d, i)))
  return i < 0 ? island * 4 : i
}
export function nearbyPost(x: number, z: number) {
  const island = nearestSite(x, z)
  if (island < 0) return -1
  const s = sites[island]
  const k = posts.findIndex(([a, b]) => Math.hypot(x - s.x - a, z - s.z - b) < 3.2)
  return k < 0 ? -1 : island * 4 + k
}
