import * as T from 'three'
import { Bricks, tree, flower, lantern } from './islands'
import { makeLandmark } from './landmarks'
import { makePassenger, makeFerry } from './models'
import { seed } from './sky'
import { skyGround, skyWalk, skyZone } from './daily/sky-map'

export const places = [
  {
    name: '数位银行',
    person: '阿栗',
    x: -9.6,
    z: -8,
    r: 0.55,
    color: '#c27815',
    story: '洪水冲散了金库的数位牌。把数字送回正确的位置，修好金库。',
  },
  {
    name: '桥头灯塔',
    person: '小北',
    x: 9.6,
    z: -8,
    r: -0.55,
    color: '#d15239',
    story: '灯塔的光偏了。用量角器和三角尺校准航道，带船队回家。',
  },
  {
    name: '码头货栈',
    person: '小满',
    x: -18,
    z: 5,
    r: 1.54,
    color: '#267fa5',
    story: '货轮要出港了。帮我核对装箱单，别让仓库多发或少发。',
  },
  {
    name: '津味早餐铺',
    person: '豆豆',
    x: 18,
    z: 5,
    r: -1.54,
    color: '#c56332',
    story: '早市开张了！备货、接单、送餐，今天换你来掌柜。',
  },
  {
    name: '几何农场',
    person: '麦穗',
    x: -9.8,
    z: 18,
    r: 2.65,
    color: '#358855',
    story: '小羊钻出围栏啦！拉直篱笆，修好边角，再圈出一片新草场。',
  },
  {
    name: '海河客流站',
    person: '小津',
    x: 9.8,
    z: 18,
    r: -2.65,
    color: '#087b8f',
    story: '哪一站最忙？看看客流图，把船派到最需要的码头。',
  },
  { name: '海鸥广场', person: '小海鸥', x: 1.49, z: 1.65, r: 0, color: '#047990', story: '' },
  { name: '星灯宝岛', person: '老船长', x: 0, z: -31, r: 0, color: '#7a55a0', story: '' },
  { name: '我的工地', person: '建造师', x: 30, z: 5, r: 0, color: '#307d48', story: '' },
  { name: '游乐码头', person: '彩窗师', x: 0, z: 21.9, r: Math.PI, color: '#b55a20', story: '' },
]
export const guideSpot = (i: number) => {
  const s = places[i],
    d = i < 6 ? 4.15 : i === 7 ? 1.75 : i === 8 ? 6.5 : i === 9 ? 2.6 : 0
  return { x: s.x + Math.sin(s.r) * d, z: s.z + Math.cos(s.r) * d }
}
export const starRoute = [
  [0, -5],
  [-6, -3],
  [-14, 4],
  [-10, 12],
  [0, 17],
  [11, 12],
  [14, 3],
  [6, -6],
  [0, 1.4],
]
export function onLand(x: number, z: number) {
  if (skyZone(x)) return skyGround(x, z)
  return (
    (Math.abs(x) <= 22.65 && z >= -15.65 && z <= 23.65) ||
    (Math.abs(x) < 2.24 && z >= -31 && z <= -15) ||
    (Math.abs(x) < 6.65 && z >= -36.6 && z < -25) ||
    (x > 22 && x < 27 && Math.abs(z - 12) < 1.8) ||
    (x >= 26.3 && x < 41.6 && z >= -2.6 && z <= 12.9)
  )
}
// Each box uses the local ground plane of its model. Transform once at startup,
// then only test the few nearby walls. A round body can slide past corners.
type Wall = { x: number; z: number; hx: number; hz: number; cos: number; sin: number }
const walls: Wall[] = []
const buckets = new Map<number, Wall[]>()
const bucket = (v: number) => Math.floor(v / 5)
function wall(x: number, z: number, w: number, d: number, station?: number) {
  const site = station === undefined ? undefined : places[station]
  const cos = Math.cos(site?.r ?? 0),
    sin = Math.sin(site?.r ?? 0)
  if (site) [x, z] = [site.x + x * cos + z * sin, site.z + z * cos - x * sin]
  const block = { x, z, hx: w / 2, hz: d / 2, cos, sin }
  walls.push(block)
  // One extra metre covers both the player and the smaller kitten.
  const dx = (Math.abs(w * cos) + Math.abs(d * sin)) / 2 + 1
  const dz = (Math.abs(w * sin) + Math.abs(d * cos)) / 2 + 1
  for (let i = bucket(x - dx); i <= bucket(x + dx); i++)
    for (let j = bucket(z - dz); j <= bucket(z + dz); j++) {
      const key = i * 64 + j
      const group = buckets.get(key)
      if (group) group.push(block)
      else buckets.set(key, [block])
    }
}
// Bottom courses, overhanging counters, hay, crates and the crane post. The
// thin paving slabs under the buildings stay walkable. Local +z faces the NPC.
wall(0, 0, 6.5, 4.2, 0)
wall(0, -0.34, 3.62, 1.94, 1)
wall(0, -0.34, 3.02, 3.01, 1)
wall(0, -0.34, 1.94, 3.62, 1)
wall(0, 1.78, 1.41, 0.74, 1)
wall(-2, -0.15, 1.36, 1.2, 1)
wall(-1.5, 1.08, 0.83, 0.84, 1)
wall(-1.72, -1.65, 0.76, 0.6, 1)
wall(2, -0.38, 1.36, 1.71, 1)
wall(1.8, 0.76, 1.04, 0.86, 1)
wall(0, 0, 6.55, 3.59, 2)
wall(-2.36, 2.22, 1.7, 0.96, 2)
wall(3.55, 0.64, 0.45, 0.45, 2)
wall(0, 0, 5.5, 3.4, 3)
wall(0, 1.94, 5.99, 1.1, 3)
wall(0, 0.125, 5.1, 4.05, 4)
wall(0, -0.11, 5.57, 3.36, 5)
wall(0, 1.53, 2.11, 0.52, 5)

const trees = [
  [14, -10],
  [-14, -10],
  [16, -6],
  [-16, -6],
  [-4, -10],
  [4, -10],
  [-6, 16],
  [6, 16],
  [-13, 16],
  [14, 16],
  [-21, 0],
  [21, 0],
  [-19, 12],
  [19, 10],
  [-19, -10],
  [19, -12],
  [-4, 22],
  [4, 22],
  [-5, -33],
  [5, -33],
]
const plazaLamps = [
  [-4.65, -2],
  [4.65, -2],
  [-3.8, 8.25],
  [3.8, 8.25],
]
const flagPosts = [-12, -8, -4, 4, 8, 12]
for (const [x, z] of trees) wall(x, z, 0.57, 0.57)
for (const [x, z] of plazaLamps) wall(x, z, 0.81, 0.82)
for (const x of flagPosts) wall(x, -6, 0.1, 0.1)
for (const s of [-1, 1]) {
  for (let i = 0; i < 6; i++) {
    wall(s * 3.14, 2.84, 0.36, 0.36, i)
    wall(s * 3.14, -2.42, 0.99, 0.93, i)
  }
  wall(s * 3.29, 0.31, 1, 1.5, 4)
  for (let x = 6; x <= 18; x += 6) {
    wall(x * s, -14.6, 0.58, 0.58)
    wall(x * s, 22, 0.58, 0.58)
  }
  for (const z of [0.1, 8.9]) wall(6 * s, z, 2.42, 0.69)
  // North fence, rail and wheel supports. The centre gate opens dynamically.
  wall(12 * s, -15.45, 18.21, 0.21)
  wall(2.28 * s, -20.68, 0.31, 9.6)
  wall(3.35 * s, -24.85, 0.59, 0.71)
  wall(4.82 * s, -24.68, 1.65, 0.7)
  wall(2 * s, 21.6, 0.72, 0.68)
}
wall(22.5, -15.45, 3.01, 0.11)
wall(0, 21.55, 3.75, 0.44)
wall(0, -31, 2.5, 1.57)
wall(0, -30.16, 0.49, 0.17)

export function walkable(x: number, z: number, radius = 0.47) {
  if (skyZone(x)) return skyWalk(x, z, radius)
  if (!onLand(x, z)) return false
  const nearby = radius <= 1 ? buckets.get(bucket(x) * 64 + bucket(z)) : walls
  if (!nearby) return true
  const r2 = radius * radius
  for (const w of nearby) {
    const dx = x - w.x,
      dz = z - w.z
    const a = Math.max(0, Math.abs(dx * w.cos - dz * w.sin) - w.hx)
    const b = Math.max(0, Math.abs(dx * w.sin + dz * w.cos) - w.hz)
    if (a * a + b * b <= r2) return false
  }
  return true
}

export const loot = Array.from({ length: 36 }, (_, i) => {
  const a = ((i % 12) * Math.PI) / 6 + 0.18,
    d = i < 12 ? (i % 2 ? 7.15 : 9.25) : i < 24 ? 12.75 : 17.55
  // Keep the original pick-up IDs stable. This last crate used to overlap a tree.
  if (i === 34) return { x: -15.65, z: 15.8, kind: 0 }
  return { x: Math.sin(a) * d, z: Math.cos(a) * d + 4.5, kind: i % 5 === 2 ? 2 : i % 2 }
}).filter((a) => walkable(a.x, a.z))
function structure(i: number) {
  const g = new T.Group(),
    v = new Bricks(),
    b = v.add.bind(v)
  if (i === 0) {
    b(0, 0, 0, 6.5, 0.4, 4.2, 0xdbb478)
    b(0, 0.4, -0.35, 5.8, 3.4, 3.05, 0xffe6a8)
    for (const x of [-2.58, -1.15, 1.15, 2.58]) {
      b(x, 0.4, 1.55, 0.56, 3.05, 0.52, 0xfff4da)
      b(x, 0.38, 1.55, 0.78, 0.43, 0.76, 0xe3bf88)
      b(x, 3.21, 1.55, 0.79, 0.38, 0.78, 0xfbe0ab)
    }
    b(0, 0.4, 1.23, 1.54, 2.33, 0.25, 0x306083)
    b(0, 0.4, 1.38, 0.095, 2.33, 0.07, 0xffc54c)
    for (let s of [-1, 1]) {
      b(1.83 * s, 1.14, 1.18, 0.69, 1.63, 0.18, 0x30aabe)
      b(1.83 * s, 1.95, 1.31, 0.73, 0.09, 0.12, 0xfffaec)
      b(0.17 * s, 1.44, 1.45, 0.12, 0.52, 0.09, 0xffdf67)
    }
    b(0, 3.52, 0, 6.61, 0.42, 4.24, 0xf9cc81)
    for (let j = 0; j < 5; j++) b(0, 3.93 + j * 0.31, 0, 6.6 - j * 1.19, 0.33, 4.13, 0x118498 + j * 0x020305)
    for (let i = 0; i < 8; i++) b(0, 4.5, 2.1, 1, 0.99, 0.17, 0xffc632, (i * Math.PI) / 4)
    b(0, 4.63, 2.25, 0.31, 0.73, 0.16, 0xb56713)
  } else if (i === 3) {
    b(0, 0, 0, 5.5, 3.1, 3.4, 0xca542a)
    b(0, 1.1, 1.7, 4.8, 1.6, 0.14, 0x47312d)
    for (const x of [-2.55, 2.55]) b(x, 0, 2.1, 0.19, 3.42, 0.19, 0x82402c)
    for (let k = 0; k < 11; k++) {
      const col = k % 2 ? 0xfff6d4 : 0xef5938
      b((k - 5) * 0.55, 3.1, 1.65, 0.55, 0.18, 1.85, col)
      b((k - 5) * 0.55, 2.63, 2.54, 0.55, 0.49, 0.19, col)
    }
    b(0, 3.27, -0.2, 6.1, 0.3, 3.5, 0x107f84)
    b(0, 0.95, 1.94, 5.99, 0.22, 1.1, 0xffc272)
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.55
      b(x, 1.16, 2, 0.98, 0.22, 0.83, 0xbc7234)
      for (let s of [-1, 1]) {
        b(x + s * 0.21, 1.37, 2, 0.39, 0.34, 0.44, 0xffefd9)
        b(x + s * 0.21, 1.7, 2, 0.18, 0.09, 0.18, 0xffdbad)
      }
    }
    for (let i = 0; i < 4; i++) b(0, 3.57 + i * 0.25, 0.2, 2.2 - i * 0.42, 0.26, 1.69 - i * 0.31, 0xffedc4)
  } else if (i === 4) {
    b(0, 0.01, 0, 5.1, 3.32, 3.8, 0xe34e34)
    for (let i = 0; i < 6; i++) b(0, 3.25 + i * 0.34, 0, 6.26 - i * 0.91, 0.39, 4.49, 0x215571)
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      b(2.42 * s, 0, 1.9, 0.2, 3.4, 0.18, 0xfff6db)
      b(0.87 * s, 0, 1.96, 1.6, 2.47, 0.15, 0xa63729)
      b(1.79 * s, 0, 2.05, 0.18, 2.7, 0.2, 0xfff6db)
      for (let j = 0; j < 10; j++) b((j - 4.5) * 0.29 * s, 0.1 + j * 0.236, 2.08, 0.41, 0.25, 0.14, 0xfff4e0)
      b(s * 3.29, 0, 0.31, 1, 1.5, 1.5, 0xffc331)
    }
    b(0, 2.57, 2, 3.8, 0.21, 0.28, 0xffeecf)
  } else {
    const m = makeLandmark(i === 1 ? 0 : i === 2 ? 1 : 2)
    m.scale.setScalar(i === 1 ? 1.54 : 1.23)
    g.add(m)
    if (i === 2) {
      for (let i = 0; i < 4; i++) {
        const x = -2.8 + (i % 2) * 0.88
        b(x, 0.82 * Math.floor(i / 2), 2.2, 0.81, 0.81, 0.89, 0xd78237)
        b(x, 0.82 * Math.floor(i / 2) + 0.14, 2.67, 0.53, 0.53, 0.04, 0xedaf66)
      }
      b(3.55, 0, 0.64, 0.45, 6, 0.45, 0xffba23)
      b(2.18, 5.89, 0.64, 4.8, 0.42, 0.52, 0xffc328)
      b(0.31, 4.04, 0.64, 0.08, 2, 0.08, 0x364457)
    }
  }
  b(0, 0, 0, 7.4, 0.085, 5.2, 0xf2d39c)
  for (const x of [-3.14, 3.14]) {
    lantern(b, x, 2.84, 0.02)
    b(x, 0, -2.42, 0.99, 0.86, 0.93, 0x55ad45)
  }
  g.add(v.bake())
  return g
}
function makeWheel() {
  const g = new T.Group()
  const mat = new T.MeshLambertMaterial({ color: 0xfff9e4 })
  for (let r of [7.15, 6.56]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.119, 5, 48), mat)
    g.add(ring)
  }
  const beam = new T.BoxGeometry(0.11, 13.98, 0.11)
  for (let i = 0; i < 9; i++) {
    const spoke = new T.Mesh(beam, mat)
    spoke.rotation.z = (i * Math.PI) / 9
    g.add(spoke)
  }
  const cabins: T.Group[] = []
  for (let i = 0; i < 18; i++) {
    const cabin = new T.Group(),
      b = new Bricks()
    b.add(0, -0.4, 0, 1.05, 0.38, 0.98, [0xf65045, 0xffce36, 0x0f94bd][i % 3])
    b.add(0, -0.03, 0, 0.94, 0.53, 0.85, 0xb0eeff)
    b.add(0, 0.48, 0, 1.12, 0.19, 1.03, 0xfffbde)
    cabin.position.set(7.13 * Math.cos((i * Math.PI) / 9), 7.13 * Math.sin((i * Math.PI) / 9), 0)
    cabin.add(b.bake())
    g.add(cabin)
    cabins.push(cabin)
  }
  g.position.set(0, 9.58, -24.9)
  return { g, cabins }
}
export function createCity(scene: T.Scene) {
  const tiles = new Bricks(),
    b = tiles.add.bind(tiles),
    random = seed(8295)
  const dark = new Bricks(),
    flat = dark.add.bind(dark)
  const grass = (x: number, z: number, w: number, d: number) => {
    b(x, -1.9, z, w, 1.45, d, 0xd99c5a)
    b(x, -0.45, z, w, 0.45, d, 0x83cb46)
  }
  grass(0, 4, 46, 40)
  grass(0, -31, 14, 12)
  grass(34, 5, 16, 16)
  for (let k = 0; k <= 9; k++) {
    b(0, -0.26, -16.23 - k * 0.94, 4.8, 0.31, 0.894, 0xd78a49)
    if (k % 2 === 0)
      for (let s of [-1, 1]) {
        b(2.28 * s, -1.45, -16.28 - k * 0.94, 0.24, 2.35, 0.24, 0x8b4a2c)
        b(2.28 * s, 0.9, -16.28 - k * 0.94, 0.31, 0.21, 0.31, 0xffda65)
      }
  }
  b(24.6, -0.35, 12, 3.34, 0.39, 3.82, 0xd78a48)
  for (let s of [-1, 1]) {
    b(s * 2.27, 0.57, -20.68, 0.1, 0.14, 9.6, 0xffcb83)
    b(s * 3.35, 0, -24.85, 0.59, 9.8, 0.71, 0xe7f7ff)
    for (let i = 0; i < 16; i++) b(s * (5.3 - i * 0.32), i * 0.59, -24.68, 0.68, 0.62, 0.7, 0xf7fdff)
  }
  b(0, 9.16, -24.8, 1.81, 1.54, 0.98, 0xffae19)
  b(0, -1.72, 0, 340, 0.16, 340, 0x29c1db)
  for (let i = 0; i < 260; i++) {
    const x = random() * 114 - 57,
      z = random() * 104 - 52
    if (!onLand(x, z))
      flat(x, -1.527, z, random() * 2 + 1, 0.015, random() * 0.3 + 0.11, i % 3 === 0 ? 0x98edf0 : 0x52d5e5)
  }
  // A distant skyline, greensward, islands and low clouds on all horizons.
  for (let i = 0; i < 94; i++) {
    const a = i * 0.067,
      r = 48 + random() * 22,
      h = 2 + random() * 12
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    b(x, -1.7, z, 4 + random() * 4, h, 6, [0x61a6c4, 0x95ced9, 0x76bacb, 0xa7dfde][i % 4])
    if (i % 3 === 0) b(x, h - 1.7, z, 2.5, h * 0.22, 2.57, 0x98dce0)
    if (i % 5 === 0) {
      flat(x, 14 + random() * 10, z, 12, 2.12, 5.2, 0xfffef6)
      flat(x, 15 + random() * 10, z, 6.63, 2.26, 5.1, 0xfffef6)
    }
    if (i % 2 === 0) {
      const jx = 37 * Math.sin(a),
        jz = 37 * Math.cos(a)
      if ((jx > 22 && Math.abs(jz) < 17) || (Math.abs(jx) < 8 && jz < 0)) continue
      grass(jx, jz, 5.25, 5.33)
      tree(b, jx, jz, 1.45 + random(), i % 4, 0)
    }
  }
  // Plaza, converging sandstone paths and compass mosaic.
  for (let x = -22; x < 23; x++)
    for (let z = -15; z < 24; z++) {
      const d = Math.hypot(x, z - 4)
      const path =
        Math.abs(d - 12.1) < 1.45 ||
        d < 4.9 ||
        Math.abs(x) <= 1 ||
        Math.abs(z - 5) <= 1 ||
        (Math.abs(x - 0.76 * (z - 4)) < 1.45 && Math.abs(z - 4) < 15) ||
        (Math.abs(x + 0.76 * (z - 4)) < 1.45 && Math.abs(z - 4) < 15) ||
        (z === 12 && x > 10)
      if (path) {
        let col = [0xffdaa0, 0xf4c889, 0xffe3ae, 0xfad59a][Math.floor(4 * random())]
        if (Math.abs(d - 4) < 0.5) col = 0xffecbe
        if (d < 3.5) col = x === 0 || z === 4 ? 0xffc13a : 0xefe8cc
        if (d < 1.5) col = 0x189aa6
        b(x, 0, z, 0.983, 0.024, 0.983, col)
      } else if (random() < 0.36) b(x, 0.008, z, 0.96, 0.008, 0.96, random() < 0.45 ? 0x90d247 : 0x78c243)
      else if (random() < 0.22) {
        for (let k = 0; k < 2; k++)
          flower(
            b,
            x + random() * 0.57,
            0,
            z + random() * 0.56,
            [0xff694a, 0xffcf34, 0xfff6e1][iMod(x + z + k, 3)],
            0.59 + random() * 0.58,
          )
      }
    }
  for (let i = 0; i < trees.length; i++) {
    const [x, z] = trees[i]
    tree(b, x, z, 1.28 + random() * 0.66, i % 4, 0)
    for (let j = 0; j < 4; j++)
      b(
        x + random() * 2 - 1,
        0.05,
        z + random() * 1.6 - 0.8,
        0.73,
        0.4 + random() * 0.6,
        0.71,
        j % 2 ? 0x269658 : 0x57bd39,
      )
  }
  for (let i = -21; i <= 21; i += 3) {
    if (Math.abs(i) < 3) continue
    if (i % 2 === 0) {
      tree(b, i, -14.6, 1.17 + random() * 0.8, Math.abs(i % 5), 0)
      tree(b, i, 22, 1.3 + random() * 0.64, 2, 0)
    }
    b(i, 0, -15.45, 0.21, 1.12, 0.21, 0x9d6439)
    if (i !== -3) b(i + 1.5, 0.71, -15.45, 3.01, 0.17, 0.11, 0xfab773)
  }
  for (const [x, z] of plazaLamps) {
    lantern(b, x, z, 0)
    b(x, 0, z, 0.81, 0.29, 0.82, 0xd6a36b)
    for (let t = 0; t < 4; t++) flower(b, x + 0.31 * (t - 1.5), 0.31, z - 0.24, t % 2 ? 0xf66b38 : 0xffde45, 0.9)
  }
  for (const x of [-6, 6])
    for (const z of [0.1, 8.9]) {
      b(x, 0.37, z, 2.42, 0.18, 0.68, 0xbf6d31)
      b(x, 0.76, z - 0.29, 2.42, 0.25, 0.1, 0xdd9148)
      for (let s of [-1, 1]) b(x + 0.87 * s, 0, z, 0.14, 0.77, 0.49, 0x495443)
    }
  const banners: T.Group[] = []
  for (let i = 0; i < 6; i++) {
    const s = places[i],
      house = structure(i)
    house.position.set(s.x, 0, s.z)
    house.rotation.y = s.r
    scene.add(house)
    const pos = guideSpot(i)
    const npc = makePassenger(i + 3)
    npc.position.set(pos.x, 0, pos.z)
    npc.scale.setScalar(1.95)
    npc.rotation.y = s.r
    scene.add(npc)
    const lamp = new T.Group()
    const fx = new Bricks()
    fx.add(0, 0, 0, 0.69, 0.7, 0.69, 0xffdd37)
    fx.add(0, -0.27, 0, 0.3, 1.26, 0.3, 0xffef89)
    lamp.add(fx.bake(false))
    lamp.position.set(pos.x, 2.48, pos.z)
    banners.push(lamp)
    scene.add(lamp)
  }
  for (const x of flagPosts) {
    b(x, 0, -6, 0.1, 4.08, 0.1, 0xac7245)
    if (x === -4 || x === 12) continue
    for (let k = 0; k < 8; k++) {
      const y = 3.96 - Math.sin((k * Math.PI) / 8) * 0.41
      b(x + k * 0.5, y, -6, 0.53, 0.046, 0.041, 0x775d37)
      b(x + k * 0.5, y - 0.41, -6, 0.355, 0.412, 0.053, [0xff7351, 0xffd030, 0x2acac2, 0xffac52][k % 4])
    }
  }
  const wheel = makeWheel()
  scene.add(wheel.g)
  const boat = makeFerry()
  boat.position.set(17, -1.46, -19.8)
  boat.scale.setScalar(1.32)
  scene.add(boat)
  const mascot = new T.Group(),
    bird = new Bricks(),
    a = bird.add.bind(bird)
  a(0, 0.25, 0, 1, 0.9, 0.74, 0xeaf5f7)
  a(0, 1, 0, 1.17, 0.88, 0.97, 0xfffefa)
  for (const s of [-1, 1]) {
    a(0.24 * s, 0.055, 0.13, 0.27, 0.21, 0.48, 0xff971d)
    a(0.56 * s, 0.36, 0, 0.31, 0.64, 0.56, 0xb4dbef)
    a(0.3 * s, 1.4, 0.49, 0.12, 0.19, 0.083, 0x134061)
    a(0.39 * s, 1.27, 0.518, 0.18, 0.093, 0.085, 0xff9991)
  }
  a(0, 1.16, 0.55, 0.48, 0.19, 0.29, 0xffa821)
  a(0, 1.86, 0.09, 1.32, 0.15, 1.09, 0x105580)
  a(0, 2.01, 0, 1.18, 0.24, 0.88, 0xffffff)
  a(0, 2, 0.479, 0.32, 0.25, 0.11, 0xffc833)
  a(0, 0.91, 0, 1.04, 0.17, 0.87, 0xfe6438)
  mascot.add(bird.bake())
  mascot.position.set(places[6].x, 0.03, places[6].z)
  scene.add(mascot)
  // A striped canopy frames the stained-glass painting earned by the player.
  for (const x of [-2, 2]) {
    b(x, 0.01, 21.6, 0.26, 4.7, 0.3, 0x127e92)
    b(x, 0.03, 21.6, 0.72, 0.61, 0.68, 0xfa7661)
    b(x, 4.7, 21.6, 0.42, 0.52, 0.42, 0xffcb2e)
  }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.46,
      c = i % 2 ? 0xff5c41 : 0xfff2cf
    b(x, 4, 21.8, 0.46, 0.37, 2.65, c)
    b(x, 3.77, 20.51, 0.46, 0.42, 0.23, c)
    b(x, 4.37, 21.9, 0.46, 0.27, 1.87, c)
  }
  b(0, 0.01, 21.61, 3.75, 3.89, 0.31, 0x164f70)
  const pattern = new Bricks()
  for (let i = 0; i < 100; i++)
    pattern.add(1.593 - (i % 10) * 0.354, 3.27 - Math.floor(i / 10) * 0.354, 21.4, 0.342, 0.342, 0.13, 0xfff4da)
  const mosaic = pattern.bake(false)
  scene.add(mosaic)
  const painter = makePassenger(7)
  painter.position.set(-1.64, 0.025, 19.53)
  painter.scale.setScalar(1.8)
  painter.rotation.y = 2.59
  scene.add(painter)
  const chest = new Bricks(),
    ch = chest.add.bind(chest)
  ch(0, 0, 0, 2.43, 1.58, 1.43, 0x9e5421)
  ch(0, 1, 0, 2.5, 0.17, 1.52, 0xffc230)
  for (const s of [-1, 1]) ch(s * 0.88, 0, 0, 0.22, 1.68, 1.57, 0xffc83a)
  ch(0, 0.74, 0.84, 0.49, 0.59, 0.17, 0xfff196)
  const captain = makePassenger(5)
  captain.scale.setScalar(2.2)
  captain.position.set(1.86, 0.04, -30.7)
  captain.rotation.y = -0.67
  scene.add(captain)
  const box = chest.bake()
  box.position.set(0, 0.03, -31)
  scene.add(box)
  scene.add(tiles.bake(), dark.bake(false))
  const gate = new Bricks()
  for (let s of [-1, 1]) {
    gate.add(s * 2.08, 0, 0, 0.52, 2.38, 0.49, 0x164e70)
    gate.add(s * 2.08, 2.38, 0, 0.74, 0.45, 0.67, 0xf7d046)
  }
  for (let j = 0; j < 10; j++) gate.add(j * 0.42 - 1.89, 0.76, 0, 0.42, 0.43, 0.27, j % 2 ? 0xff6655 : 0xfff8da)
  const barrier = gate.bake()
  barrier.position.set(0, 0, -15.9)
  scene.add(barrier)
  const beacons = places.slice(0, 6).map((s) => {
    const banner = new Bricks()
    banner.add(0, 0, 0, 0.16, 2.5, 0.16, 0x80522c)
    banner.add(0.8, 1.44, 0, 1.58, 1, 0.16, 0xffc42a)
    banner.add(0.8, 1.57, 0.04, 0.36, 0.74, 0.22, 0xfff6bf)
    banner.add(0.8, 1.8, 0.04, 0.83, 0.3, 0.22, 0xfff6bf)
    const mesh = banner.bake(false)
    mesh.position.set(s.x + 2.8 * Math.cos(s.r), 3.25, s.z - 2.8 * Math.sin(s.r))
    mesh.rotation.y = s.r
    scene.add(mesh)
    return mesh
  })
  const gems = loot.map((l) => {
    const bricks = new Bricks(),
      a = bricks.add.bind(bricks)
    if (l.kind === 0) {
      a(0, 0, 0, 0.77, 0.56, 0.58, 0x9b552f)
      a(0.39, 0.035, 0, 0.03, 0.49, 0.49, 0xffca79)
      a(-0.39, 0.035, 0, 0.03, 0.49, 0.49, 0xffca79)
      a(0, 0.16, 0, 0.19, 0.53, 0.62, 0xb77433)
    }
    if (l.kind === 1) {
      a(0, 0.05, 0, 0.64, 0.45, 0.55, 0x59869d)
      a(0.07, 0.5, 0, 0.46, 0.19, 0.42, 0xb4d4de)
    }
    if (l.kind === 2) {
      a(0, 0, 0, 0.45, 0.73, 0.46, 0xffbb0d)
      a(0, 0.18, 0, 0.76, 0.34, 0.51, 0xffdb23)
      a(0, 0.28, 0, 0.82, 0.12, 0.6, 0xfff4a3)
    }
    const m = bricks.bake()
    m.position.set(l.x, 0.2, l.z)
    scene.add(m)
    return m
  })
  return { wheel, boat, mascot, gems, banners, barrier, beacons, mosaic }
}
function iMod(x: number, n: number) {
  return ((x % n) + n) % n
}
