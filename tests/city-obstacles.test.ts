import { test } from 'node:test'
import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { createServer } from 'vite'

// Use the game's own TS resolution without opening a port or creating the 3D scene.
const loader = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { places, guideSpot, starRoute, loot, walkable } = (await loader.ssrLoadModule(
  '/src/city.ts',
)) as typeof import('../src/city.ts')
await loader.close()

test('六站墙体和突出柜台、吊车、货箱均有碰撞，玩家与猫使用各自半径', () => {
  const blocked = (i: number, u: number, v: number) => {
    const { x, z, r } = places[i]
    const a = x + u * Math.cos(r) + v * Math.sin(r),
      b = z - u * Math.sin(r) + v * Math.cos(r)
    equal(walkable(a, b, 0.27), false)
    equal(walkable(a, b), false)
  }
  for (let i = 0; i < 6; i++) {
    blocked(i, 0, 0)
    blocked(i, 3.14, 2.84)
    blocked(i, -3.14, -2.42)
  }
  blocked(0, -3.2, 2.06)
  blocked(1, 0, 2.1)
  blocked(2, -2.8, 2.61)
  blocked(2, 3.55, 0.64)
  blocked(3, 2.79, 2.44)
  blocked(4, 3.7, 1)
  blocked(5, -2.45, 0.3)
  equal(walkable(0, 20.98), false)
  equal(walkable(0, 20.98, 0.27), true)
  equal(walkable(2.33, 21.6), false)
  equal(walkable(0, -31), false)
  equal(walkable(0, -29.75), false)
  for (const sign of [-1, 1]) {
    equal(walkable(sign * 6, -15.45), false)
    equal(walkable(sign * 2.06, -20), false)
    equal(walkable(sign * 1.5, -20), true)
  }
  for (let z = -29; z < 0; z += 0.1) ok(walkable(0, z))
  for (let x = 21; x < 29; x += 0.1) ok(walkable(x, 12))
})

test('十个地点的传送点和交谈位置、原有 33 个掉落物、九段直线路径均可通行', () => {
  places.forEach(({ r }, i) => {
    const { x, z } = guideSpot(i)
    ok(walkable(x, z))
    const [a, b] =
      i < 6
        ? [x + Math.sin(r) * 2.7, z + Math.cos(r) * 2.7]
        : [
            [0, 8],
            [-1.4, -28.3],
            [34, 12.55],
            [1.82, 16.75],
          ][i - 6]
    ok(walkable(a, b))
  })
  const sources = Array.from({ length: 36 }, (_, i) => i).filter((i) => ![25, 31, 33].includes(i))
  deepStrictEqual(
    loot.map((l) => l.kind),
    sources.map((i) => (i % 5 === 2 ? 2 : i % 2)),
  )
  for (const point of loot) ok(walkable(point.x, point.z))
  let x = 0,
    z = 5
  for (const [tx, tz] of starRoute) {
    for (let j = 0; j <= 128; j++) ok(walkable(x + ((tx - x) * j) / 128, z + ((tz - z) * j) / 128, 0.65))
    x = tx
    z = tz
  }
})
