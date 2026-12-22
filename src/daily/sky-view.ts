import * as T from 'three'
import { Bricks, tree, flower } from '../islands'
import { groves, landmarkZ, lanes, posts, sites, skyColors } from './sky-map.ts'
import { delivered, routes, type DailyLog } from './route.ts'
import { sightseeing } from './sights'
import { sightseeingEast } from './sights-east'

const digits = ['010110010010111', '111001111100111', '111001111001111', '101101111001001']
function platform(i: number) {
  const b = new Bricks(),
    add = b.add.bind(b),
    paint = skyColors[i]
  // The stepped footprint follows the clipped corners of the walkable surface.
  for (let layer = 0; layer < 4; layer++) {
    const length = 26 - layer * 2.65,
      y = [-0.47, -1.38, -2.18, -3.18][layer]
    const c = [paint, 0xcb9865, 0xa8795a, 0x907a77][layer]
    add(0, y, 0, length, [0.47, 0.91, 0.8, 1][layer], length - 6, c)
    for (const sign of [-1, 1])
      for (let j = 1; j <= 3; j++) {
        add(0, y, sign * ((length - 6) / 2 + j - 0.5), length - 2 * j + 1, [0.47, 0.91, 0.8, 1][layer], 1, c)
      }
  }
  for (let n = 0; n < 8; n++) {
    const a = (n * Math.PI) / 4
    add(6 * Math.cos(a), -4 - (n % 3), 6 * Math.sin(a), 3.6, 3.2, 3.6, 0x746877)
  }
  const path = 0xffde9e
  add(0, 0.002, 5, 26, 0.025, 3.9, path)
  add(8, 0.003, i < 4 ? -3 : 8, 3.95, 0.027, i < 4 ? 20 : 10, path)
  add(0, 0.002, 0.65, 9, 0.033, 5.6, 0xf5d7a8)
  for (const side of [-1, 1]) add(side * 6.2, 0.003, -1, 2.7, 0.033, 11, 0xf9dfa9)
  add(0, 0.005, -4.6, 7.6, 0.08, 5.3, 0xfbe7bc)
  const accent = Number.parseInt(routes[i].color.slice(1), 16)
  for (let j = -12; j <= 12; j += 2) add(j, 0.034, 5, 1, 0.017, 0.17, 0xfff4d0)
  for (const [n, [x, z]] of posts.entries()) {
    add(x, 0, z, 1.15, 0.13, 1.02, 0x96724d)
    add(x, 0.12, z, 0.2, 1.16, 0.24, 0x824727)
    add(x, 1.02, z, 1.04, 0.92, 0.78, accent)
    add(x, 1.94, z, 0.83, 0.14, 0.78, 0xffcf5b)
    add(x, 1.62, z + 0.396, 0.76, 0.12, 0.06, 0x17314c)
    add(x, 1.11, z + 0.4, 0.68, 0.39, 0.06, 0xfff9df)
    for (const sign of [-1, 1])
      for (let j = 0; j < 4; j++) add(x + sign * 0.084 * j, 1.24 + 0.053 * j, z + 0.435, 0.08, 0.06, 0.04, 0x975331)
    for (const [j, bit] of digits[n].split('').entries())
      if (bit === '1')
        add(x + ((j % 3) - 1) * 0.18, 0.052, z + 1 + Math.floor(j / 3) * 0.18, 0.18, 0.035, 0.18, 0x26516b)
  }
  for (const [j, [x, z]] of groves.entries()) {
    const size = 1 + (j % 3) * 0.17
    if (i === 0 || i === 6) {
      add(x, 0, z, 0.61, size * 2.6, 0.6, 0x417f67)
      add(x - 0.6, 1, z, 1.4, 0.46, 0.43, 0x489471)
      add(x - 1.05, 1.3, z, 0.46, 1.1, 0.44, 0x69b582)
      add(x, 2.6 * size, z, 0.36, 0.25, 0.35, 0xfb714a)
    } else tree(add, x, z, size, (i + j) % 3, 0)
  }
  for (let j = 0; j < 25; j++) {
    const x = -10 + ((j * 19) % 40) * 0.5,
      z = j % 2 ? -9 - (j % 3) : 9 + (j % 3)
    flower(add, x, 0, z, j % 2 ? accent : 0xfffcaa)
  }
  // Cantilevered clouds and waterfalls below the islands leave sight lines open.
  for (const sign of [-1, 1]) {
    add(3 * sign, -9, sign * 13, 0.92, 9, 0.18, 0x66cbfc)
    add(3 * sign - 0.46, -7, sign * 13, 0.13, 7, 0.22, 0xcdf7ff)
    add(-5 * sign, -6, sign * 16, 13, 1.4, 4.5, 0xe4f7ff)
    add(-6 * sign, -4.8, sign * 16, 7, 1.3, 3, 0xf7ffff)
  }
  return b.bake()
}
export function createSky(scene: T.Scene) {
  const root = new T.Group()
  scene.add(root)
  const islands = sites.map(({ x, z }, i) => {
    const group = new T.Group()
    group.position.set(x, 0, z)
    const sight = i < 4 ? sightseeing(i) : sightseeingEast(i)
    sight.root.position.set(0, 0.09, landmarkZ)
    const flags = posts.map(([u, v]) => {
      const b = new Bricks()
      b.add(0.56, 1.6, 0, 0.07, 1.22, 0.07, 0x784926)
      b.add(0.86, 2.43, 0, 0.62, 0.43, 0.08, 0xffc322)
      const mark = b.bake(false)
      mark.position.set(u, 0, v)
      group.add(mark)
      return mark
    })
    group.add(sight.root, platform(i))
    root.add(group)
    return { group, flags, animate: sight.animate }
  })
  const bridges = new Bricks()
  for (const lane of lanes) {
    for (let j = 0; j < 16; j++) {
      const u = (j - 7.5) * 0.75
      const tile = (a: number, y: number, w: number, h: number, d: number, c: number) => {
        const east = lane.alongX
        bridges.add(lane.x + (east ? u : a), y, lane.z + (east ? a : u), east ? w : d, h, east ? d : w, c)
      }
      tile(0, -0.18, 0.73, 0.2, 4.35, j % 2 ? 0xe2a05e : 0xefa961)
      for (const s of [-1, 1]) {
        if (j % 3 === 0) {
          tile(s * 2.14, -0.59, 0.24, 1.55, 0.22, 0x904829)
          tile(s * 2.14, 0.96, 0.35, 0.27, 0.34, 0xffce62)
        }
        tile(s * 2.14, 0.67, 0.75, 0.1, 0.11, 0xffd882)
      }
    }
  }
  root.add(bridges.bake())
  const clouds = new Bricks()
  for (let i = 0; i < 55; i++) {
    const x = -372 + ((i * 83) % 210),
      z = -42 + ((i * 43) % 140)
    const y = i % 3 === 0 ? 14 + (i % 5) : -10 - (i % 7)
    clouds.add(x, y, z, 7 + (i % 11), 1.12, 6, 0xf5fbff)
    clouds.add(x - 1, y + 1.1, z, 4 + (i % 4), 0.95, 4, 0xffffff)
  }
  root.add(clouds.bake(false))
  return {
    root,
    sync(d?: DailyLog) {
      islands.forEach((isle, k) => isle.flags.forEach((f, i) => (f.visible = !!d && delivered(d, k * 4 + i))))
    },
    animate(x: number, z: number, time: number) {
      islands.forEach(({ group, animate }) => {
        const dist = Math.hypot(group.position.x - x, group.position.z - z)
        group.visible = dist < 79
        if (dist < 49) animate(time)
      })
    },
  }
}

export function skyPlan(c: CanvasRenderingContext2D, log?: DailyLog) {
  c.fillStyle = '#edb670'
  for (const { x, z, alongX } of lanes)
    c.fillRect(x - (alongX ? 7 : 2), z - (alongX ? 2 : 7), alongX ? 14 : 4, alongX ? 4 : 14)
  sites.forEach(({ x, z }, i) => {
    c.save()
    c.translate(x, z)
    c.fillStyle = '#' + skyColors[i].toString(16).padStart(6, '0')
    c.fillRect(-13, -10, 26, 20)
    c.fillRect(-10, -13, 20, 26)
    c.fillRect(-11.5, -11.5, 23, 23)
    c.fillStyle = '#ffde9e'
    c.fillRect(-13, 3, 26, 4)
    c.fillRect(6, i < 4 ? -13 : 5, 4, i < 4 ? 20 : 8)
    c.fillStyle = routes[i].color
    c.fillRect(-3.5, landmarkZ - 2.45, 7, 4.9)
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.font = 'bold 1.4px system-ui'
    c.fillText(routes[i].name, 0, landmarkZ + 0.6)
    for (const [a, b] of groves) {
      c.fillStyle = '#387854'
      c.fillRect(a - 0.65, b - 0.65, 1.3, 1.3)
    }
    posts.forEach(([a, b], k) => {
      c.fillStyle = log && delivered(log, 4 * i + k) ? '#187549' : '#b83f20'
      c.fillRect(a - 1, b - 1, 2, 2)
      c.fillStyle = '#fff'
      c.fillText(log && delivered(log, 4 * i + k) ? '✓' : String(k + 1), a, b + 0.5)
    })
    c.restore()
  })
}
