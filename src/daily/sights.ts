import { Group, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three'
import { Bricks } from '../islands'

const ink = 0x1e4155,
  teal = 0x047c8c,
  blue = 0x37b6d2,
  ice = 0xa1f2f6
const ivory = 0xfff8dc,
  white = 0xfffdf6,
  red = 0xee4232,
  wine = 0xa73135
const sun = 0xffda50,
  honey = 0xec9226,
  wood = 0x925139,
  leaf = 0x358952
const tau = 2 * Math.PI
type Point = [number, number, number]

// All beams and trim share the same instanced box batch as the masonry.
function batch() {
  const bricks = new Bricks()
  const add = bricks.add.bind(bricks)
  const beam = (from: Point, to: Point, s: number, color: number) => {
    const a = new Vector3(...from),
      b = new Vector3(...to)
    const dir = b.clone().sub(a)
    const size = new Vector3(s, dir.length() + 0.01, s)
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize())
    bricks.entries.push([new Matrix4().compose(a.lerp(b, 0.5), q, size), color])
  }
  // Three courses approximate an octagon without overlapping coplanar faces.
  function round(x: number, y: number, z: number, r: number, h: number, color: number) {
    add(x, y, z, r * 2, h, r * 1.16, color)
    for (const s of [-1, 1]) add(x, y, z + s * r * 0.79, r * 1.16, h, 0.42 * r, color)
  }
  return { add, beam, round, bake: (lit = true) => bricks.bake(lit) }
}
type Model = { root: Group; animate: (time: number) => void }

function observatory(): Model {
  const root = new Group()
  const scene = batch(),
    { add: b, beam, round } = scene
  // A striped pad, launch tower and a freestanding model of the solar system.
  const x = -1.05
  b(x, 0, 0, 4.35, 0.28, 3.75, ink)
  b(x, 0.28, 0, 4.16, 0.15, 3.59, 0x7d98aa)
  round(x, 0.43, 0, 1.58, 0.18, ivory)
  round(x, 0.61, 0, 1.38, 0.17, 0x526f80)
  for (let j = -4; j <= 4; j++) b(x + j * 0.43, 0.25, 1.889, 0.42, 0.16, 0.052, j % 2 ? sun : ink)
  for (const z of [-1.12, -0.44]) {
    for (const px of [-3.02, -2.49]) b(px, 0.4, z, 0.12, 5.3, 0.14, ink)
    for (let j = 0; j < 6; j++) {
      b(-2.755, 0.57 + j * 0.85, z, 0.61, 0.095, 0.16, red)
      beam([-3.02, 0.64 + j * 0.85, z], [-2.49, 1.41 + j * 0.85, z], 0.074, j % 2 ? ivory : blue)
    }
  }
  b(-2.41, 5.51, -0.78, 1.65, 0.18, 0.98, ink)
  b(-2.41, 5.69, -0.78, 1.65, 0.09, 0.98, sun)
  b(-2.97, 5.78, -0.78, 0.095, 0.52, 0.095, ivory)
  b(-2.97, 6.3, -0.78, 0.19, 0.19, 0.19, red)
  round(x, 0.79, 0, 0.49, 0.4, ink)
  round(x, 1.19, 0, 0.71, 0.36, wine)
  round(x, 1.55, 0, 0.78, 0.24, red)
  round(x, 1.79, 0, 0.8, 2.93, white)
  round(x, 4.72, 0, 0.8, 0.2, red)
  round(x, 4.92, 0, 0.8, 0.58, ivory)
  for (const [i, r] of [0.8, 0.71, 0.59, 0.47, 0.34, 0.21, 0.1].entries())
    round(x, 5.5 + i * 0.235, 0, r, 0.235, i < 2 ? wine : red)
  b(x, 7.14, 0, 0.053, 0.39, 0.053, ink)
  b(x, 7.53, 0, 0.14, 0.14, 0.14, sun)
  for (const s of [-1, 1]) {
    const a = x + s * 0.97
    round(a, 0.81, 0, 0.28, 0.32, ink)
    round(a, 1.13, 0, 0.32, 1.36, ivory)
    round(a, 2.49, 0, 0.32, 0.32, red)
    round(a, 2.81, 0, 0.21, 0.26, red)
    round(a, 3.07, 0, 0.1, 0.19, red)
    for (let j = 0; j < 4; j++)
      b(a + s * (0.15 + j * 0.115), 0.82, 0.12, 0.17, 1.25 - 0.24 * j, 0.35, j === 3 ? wine : red)
    b(x + 0.32 * s, 2.05, 0.81, 0.1, 0.96, 0.055, red)
  }
  b(x, 3.33, 0.8, 0.86, 0.89, 0.13, ink)
  b(x, 3.44, 0.88, 0.64, 0.67, 0.08, blue)
  b(x - 0.12, 3.81, 0.934, 0.29, 0.18, 0.03, ice)
  b(x, 2.42, 0.837, 0.18, 0.48, 0.055, honey)
  b(x, 2.57, 0.84, 0.46, 0.17, 0.06, honey)
  round(1.9, 0, -0.27, 1.1, 0.3, teal)
  round(1.9, 0.3, -0.27, 0.87, 0.23, honey)
  b(1.9, 0.53, -0.27, 0.25, 2.26, 0.25, ink)
  const mars = batch()
  for (const [j, r] of [0.45, 0.72, 0.9, 0.96, 0.92, 0.76, 0.48].entries()) {
    mars.round(0, -0.96 + j * 0.275, 0, r, 0.275, [wine, 0xbc4336, 0xeb6241, 0xff8450, 0xef693b, 0xff9947, ivory][j])
  }
  for (let i = 0; i < 28; i++) {
    const p = (tau * i) / 28
    mars.add(1.33 * Math.cos(p), -0.07, 1.33 * Math.sin(p), 0.18, 0.12, 0.33, i % 4 ? sun : ivory, -p)
  }
  mars.add(0.26, 0.2, 0.932, 0.44, 0.24, 0.12, 0xcf4730)
  mars.add(-0.34, -0.39, 0.907, 0.25, 0.19, 0.11, wine)
  const globe = mars.bake()
  globe.position.set(1.9, 3.45, -0.27)
  globe.rotation.z = 0.34
  const satellite = batch()
  satellite.add(0, -0.32, 0, 0.7, 0.65, 0.59, ivory)
  satellite.add(0, -0.23, 0.31, 0.42, 0.43, 0.1, honey)
  satellite.add(0, -0.12, 0.36, 0.24, 0.24, 0.1, ink)
  satellite.add(0, 0.28, 0, 0.075, 0.47, 0.075, ink)
  satellite.add(0, 0.75, 0, 0.18, 0.18, 0.18, red)
  for (const s of [-1, 1]) {
    satellite.add(0.77 * s, -0.22, 0, 1.02, 0.46, 0.14, honey)
    for (let j = 0; j < 3; j++)
      satellite.add(s * (0.52 + 0.29 * j), -0.18, 0.079, 0.255, 0.38, 0.06, j % 2 ? blue : teal)
  }
  const probe = satellite.bake()
  root.add(scene.bake(), globe, probe)
  return {
    root,
    animate(time) {
      globe.rotation.y = time * 0.53
      probe.position.set(
        1.46 + 0.36 * Math.cos(time * 0.8),
        6.08 + 0.32 * Math.sin(time * 1.1),
        -0.25 + 0.25 * Math.sin(time * 0.8),
      )
      probe.rotation.z = -0.27 + 0.18 * Math.sin(time * 0.76)
      probe.rotation.y = 0.34 * Math.sin(time * 0.79)
    },
  }
}

function compass(): Model {
  const root = new Group()
  const scene = batch(),
    { add: b, beam, round } = scene
  round(0, 0, -0.22, 2.16, 0.28, ink)
  round(0, 0.28, -0.22, 1.97, 0.26, ivory)
  round(0, 0.54, -0.22, 1.8, 1.46, teal)
  round(0, 2, -0.22, 1.78, 0.21, honey)
  round(0, 2.21, -0.22, 1.65, 3.11, white)
  round(0, 5.32, -0.22, 1.82, 0.2, ink)
  round(0, 5.52, -0.22, 1.96, 0.19, sun)
  for (const [i, r] of [1.83, 1.55, 1.25, 0.93, 0.63, 0.32].entries())
    round(0, 5.71 + i * 0.245, -0.22, r, 0.245, i % 2 ? teal : blue)
  b(0, 7.18, -0.22, 0.12, 1, 0.12, ink)
  b(0, 8.18, -0.22, 0.2, 0.22, 0.2, sun)
  for (let j = 0; j < 3; j++) b(0, 0.12 * j, 2.18 - 0.21 * j, 1.78 - 0.12 * j, 0.12, 0.44, ivory)
  b(0, 0.36, 1.585, 1.12, 1.45, 0.16, ink)
  b(0, 0.37, 1.684, 0.86, 1.31, 0.09, wood)
  b(0, 1.3, 1.742, 0.56, 0.26, 0.05, ice)
  b(0.25, 0.91, 1.77, 0.13, 0.12, 0.09, sun)
  for (const s of [-1, 1]) {
    b(1.43 * s, 0.5, 0.94, 0.31, 1.51, 0.27, ivory)
    b(1.43 * s, 1.4, 1.13, 0.37, 0.48, 0.3, sun)
    b(1.43 * s, 1.88, 1.13, 0.47, 0.12, 0.4, ink)
    b(1.665 * s, 2.77, -0.17, 0.05, 1.67, 0.88, ink)
    for (const z of [-0.37, 0.03]) b(1.7 * s, 2.9, z, 0.05, 1.41, 0.29, ice)
    // A pair of folded sails frame the compass.
    b(2.1 * s, 0.02, -0.59, 0.14, 4.8, 0.14, honey)
    b(2.1 * s, 4.82, -0.59, 0.24, 0.23, 0.24, sun)
    for (let j = 0; j < 7; j++) {
      const w = 1.15 - j * 0.15
      b(s * (2.16 + w / 2), 1.16 + j * 0.48, -0.6, w, 0.48, 0.22, j === 1 || j === 5 ? blue : ivory)
    }
    beam([s * 1.9, 1.09, -0.6], [s * 3.34, 1.09, -0.6], 0.16, wood)
  }
  const cy = 3.9
  for (const [z, r, c] of [
    [1.46, 1.75, ink],
    [1.63, 1.63, honey],
    [1.77, 1.48, ivory],
  ]) {
    for (let j = -7; j <= 7; j++) {
      const y = (j * r) / 7.5
      b(0, cy + y - r / 15, z, Math.sqrt(r * r - y * y) * 2, r / 7.5, 0.17, c)
    }
  }
  for (let i = 0; i < 12; i++) {
    const p = (i * tau) / 12
    const mark = (r: number): Point => [r * Math.sin(p), cy + r * Math.cos(p), 1.89]
    beam(mark(i % 3 ? 1.24 : 1.07), mark(1.39), i % 3 ? 0.094 : 0.158, i === 0 ? red : teal)
  }
  for (const s of [-1, 1])
    for (const q of [-1, 1]) beam([s * 0.4, cy + q * 0.4, 1.876], [s * 0.73, cy + q * 0.73, 1.876], 0.08, 0xe9bd73)
  const needle = batch()
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      needle.add(0, s > 0 ? 0.165 * i : -0.165 * (i + 1), 0, 0.5 - 0.064 * i, 0.165, 0.11, s > 0 ? red : teal)
    }
  needle.add(0, -0.2, 0.09, 0.4, 0.4, 0.16, ink)
  needle.add(0, -0.12, 0.18, 0.24, 0.24, 0.07, sun)
  const hand = needle.bake()
  hand.position.set(0, cy, 2.04)
  const top = batch()
  top.add(0, 0, 0, 1.8, 0.1, 0.1, honey)
  for (let i = 0; i < 3; i++) top.add(0.83 + 0.13 * i, -0.22 + 0.09 * i, 0, 0.15, 0.54 - 0.18 * i, 0.19, red)
  top.add(-0.76, -0.15, 0, 0.4, 0.39, 0.15, sun)
  const vane = top.bake()
  vane.position.set(0, 7.81, -0.22)
  root.add(scene.bake(), hand, vane)
  return {
    root,
    animate(time) {
      hand.rotation.z = 0.6 * Math.sin(time * 0.72) + 0.16 * Math.sin(time * 1.56)
      vane.rotation.y = time * 0.62
    },
  }
}

const greenhouseGlass = new MeshLambertMaterial({ transparent: true, opacity: 0.53, depthWrite: false })

function greenhouse(): Model {
  const root = new Group()
  const scene = batch(),
    { add: b, beam } = scene
  const pine = 0x62412e,
    ginger = 0xd78e4c,
    mint = 0x79ce55
  b(0, 0, -0.17, 5.96, 0.23, 3.26, pine)
  b(0, 0.23, -0.17, 5.82, 0.32, 3.16, ginger)
  b(0, 0.55, -0.17, 6, 0.13, 3.25, pine)
  // The front stays open between mullions. Plants behind the glass give it depth.
  const glass = batch()
  for (const side of [-1, 1]) {
    const z = -0.17 + side * 1.5
    for (let j = -3; j <= 3; j++) {
      b(j * 0.95, 0.68, z, 0.145, 2.04, 0.18, wood)
      b(j * 0.95, 0.68, z, 0.21, 0.22, 0.23, pine)
      b(j * 0.95, 2.48, z, 0.23, 0.24, 0.23, ginger)
    }
    for (let j = -3; j < 3; j++) {
      if (side === 1 && (j === -1 || j === 0)) continue
      const x = 0.95 * (j + 0.5)
      glass.add(x, 0.69, z, 0.88, 1.87, 0.05, j % 2 ? 0x62c7d9 : 0x8fe2e3)
      b(x, 1.64, z, 0.87, 0.09, 0.14, ginger)
      beam([x - 0.25, 2.06, z + 0.09], [x - 0.01, 2.36, z + 0.09], 0.053, 0xd6fcf5)
      if (j % 2) beam([x, 2.09, z + 0.09], [x + 0.13, 2.25, z + 0.09], 0.044, ice)
    }
    b(0, 2.66, z, 6.15, 0.21, 0.27, pine)
    for (let j = 0; j < 5; j++) {
      const x = side * (2.73 - 0.6 * j),
        y = 2.87 + 0.29 * j
      glass.add(x, y, -0.17, 0.61, 0.17, 3.15, j % 2 ? blue : ice)
      b(x, y, z, 0.63, 0.3, 0.23, ginger)
      b(x, y, -0.17, 0.62, 0.22, 0.14, wood)
      b(x + side * 0.29, y, -0.17, 0.075, 0.22, 3.36, teal)
      // Small plants behind the lower panes.
      const px = side * (1.23 + j * 0.31)
      b(px, 0.69, 0.85, 0.28, 0.31, 0.27, 0xcc653c)
      b(px, 0.96, 0.85, 0.21, 0.34 + 0.09 * (j % 3), 0.3, leaf)
      b(px, 1.28 + 0.09 * (j % 3), 0.83, 0.18, 0.15, 0.2, j % 2 ? 0xff8786 : sun)
    }
    for (let j = -1; j <= 1; j++) {
      b(side * 2.85, 0.67, -0.17 + j, 0.14, 2.05, 0.16, wood)
      glass.add(side * 2.85, 0.7, -0.17 + j, 0.045, 1.98, 0.93, blue)
    }
    // Raised herb beds on either side of the entrance.
    b(side * 1.99, 0, 1.91, 2.17, 0.38, 0.68, wood)
    b(side * 1.99, 0.36, 1.91, 2.29, 0.12, 0.78, ginger)
    for (let j = 0; j < 7; j++) {
      const x = side * (1.07 + 0.3 * j)
      b(x, 0.48, 1.93, 0.33, 0.22 + 0.11 * (j % 2), 0.45, j % 2 ? leaf : mint)
      b(x, 0.72 + 0.11 * (j % 2), 1.93, 0.21, 0.14, 0.21, [white, 0xf87d90, sun][j % 3])
    }
    b(side * 0.47, 0.56, 1.36, 0.88, 1.95, 0.11, teal)
    b(side * 0.47, 0.94, 1.44, 0.68, 1.35, 0.06, ice)
    b(side * 0.47, 1.62, 1.49, 0.7, 0.09, 0.05, teal)
    b(side * 0.17, 1.21, 1.52, 0.11, 0.13, 0.09, honey)
    for (let i = 0; i < 3; i++) {
      const x = side * (0.42 + 0.39 * i)
      b(x, 4.07 + i * 0.19, -0.19, 0.55, 0.59, 0.62, i % 2 ? leaf : mint)
      b(x, 4.26 + i * 0.19, 0.13, 0.42, 0.12, 0.13, 0xadea6b)
    }
  }
  for (let j = 0; j < 4; j++) b(0, j * 0.14, 2.16 - j * 0.22, 1.67, 0.14, 0.42, j % 2 ? ivory : 0xe1ba83)
  b(0, 4.23, -0.17, 0.31, 0.25, 3.4, pine)
  b(0, 4.48, -0.17, 0.27, 1.73, 0.29, leaf)
  b(0, 2.86, -1.69, 3.43, 0.58, 0.19, mint)
  b(0, 3.44, -1.69, 2.07, 0.5, 0.19, leaf)
  for (const s of [-1, 1]) beam([s * 2.72, 2.84, 1.51], [0, 4.2, 1.51], 0.115, pine)
  const panes = glass.bake()
  panes.material = greenhouseGlass
  panes.castShadow = false
  // Tilt the blossom toward visitors. The two layers of petals overlap like scales.
  const flower = batch()
  for (let tier = 0; tier < 2; tier++)
    for (let j = 0; j < 10; j++) {
      const a = (tau * (j + 0.5 * tier)) / 10,
        dx = Math.sin(a),
        dy = Math.cos(a)
      const r = tier ? 0.73 : 1.29
      flower.add(
        r * dx,
        r * dy - (tier ? 0.31 : 0.42),
        tier ? 0.39 : 0,
        tier ? 0.71 : 0.89,
        tier ? 0.66 : 0.81,
        0.62,
        tier ? white : j % 3 ? 0xffe7e6 : 0xffd5d5,
      )
      flower.add(r * 1.13 * dx, r * 1.13 * dy - 0.24, tier ? 0.674 : 0.25, 0.48, 0.48, 0.26, ivory)
    }
  flower.add(0, -0.5, 0.52, 1, 0.98, 0.56, honey)
  for (let j = -1; j <= 1; j++)
    for (let k = -1; k <= 1; k++)
      flower.add(j * 0.29, k * 0.29 - 0.12, 0.83, 0.24, 0.24, 0.19, (j + k) % 2 ? sun : 0xffa72f)
  const bloom = flower.bake()
  bloom.position.set(0, 6.56, -0.17)
  bloom.rotation.x = -0.49
  const insect = batch()
  for (let i = -2; i <= 2; i++) insect.add(0.15 * i, -0.18, 0, 0.15, 0.36, 0.36, i % 2 ? ink : sun)
  for (const s of [-1, 1]) {
    insect.add(-0.03, 0.13, s * 0.225, 0.31, 0.22, 0.28, ice)
    insect.add(0.23, 0.015, s * 0.19, 0.095, 0.12, 0.06, ink)
  }
  const bee = insect.bake()
  root.add(scene.bake(), panes, bloom, bee)
  return {
    root,
    animate(time) {
      bloom.rotation.z = 0.09 * Math.sin(time * 1.28)
      bee.position.set(
        2.55 * Math.cos(time * 0.93),
        6.19 + 0.67 * Math.sin(time * 1.86) + 0.1 * Math.cos(8 * time),
        1.66 + 0.23 * Math.sin(time * 0.93),
      )
      bee.rotation.y = Math.PI / 2 + 1.37 * Math.sin(time * 0.93)
      bee.rotation.z = 0.14 * Math.cos(5 * time)
    },
  }
}

function bridge(): Model {
  const root = new Group()
  const scene = batch(),
    { add: b, beam } = scene
  b(0, 0, 0, 6.86, 0.13, 4.62, 0x217b9d)
  b(0, 0.13, 0, 6.74, 0.11, 4.48, 0x2fbbc6)
  for (let j = 0; j < 14; j++) {
    const x = j % 2 ? 2.15 : -2.15
    b(x + 0.63 * Math.sin(j * 13), 0.24, -2 + j * 0.31, 0.44 + 0.31 * (j % 3), 0.035, 0.09, j % 3 ? ice : white)
  }
  b(0, 1.85, 0, 6.8, 0.28, 1.79, ink)
  b(0, 2.13, 0, 6.8, 0.14, 1.81, 0x65768a)
  for (const side of [-1, 1]) {
    const z = side * 0.88
    b(0, 1.91, z, 6.83, 0.13, 0.11, sun)
    b(0, 2.26, z, 6.86, 0.09, 0.12, ivory)
    b(0, 2.54, z, 6.84, 0.06, 0.077, teal)
    for (let i = -8; i <= 8; i++) b(i * 0.4, 2.34, z, 0.06, 0.2, 0.06, teal)
    const x = side * 2.12
    b(x, 0.24, 0, 1.01, 0.31, 3.15, 0x395b6e)
    b(x, 0.55, 0, 0.88, 0.32, 2.99, ivory)
    b(x, 0.87, 0, 0.73, 0.98, 2.66, 0xcb8357)
    for (const dir of [-1, 1]) {
      const column = dir * 1.18
      b(x, 0.83, column, 0.51, 4.28, 0.45, wine)
      b(x, 1.11, column, 0.42, 4.54, 0.5, red)
      b(x - 0.14, 1.13, column + 0.264, 0.09, 4.46, 0.06, 0xff8055)
      b(x, 5.64, column, 0.58, 0.22, 0.64, honey)
      b(x, 5.86, column, 0.38, 0.35, 0.43, ivory)
      b(x, 6.21, column, 0.17, 0.21, 0.25, red)
      b(x, 6.42, column, 0.095, 0.23, 0.1, sun)
      for (const y of [1.34, 2.29, 4.6, 5.3]) b(x, y, column, 0.55, 0.17, 0.57, wine)
    }
    for (const y of [1.53, 4.13, 5.04, 5.48]) b(x, y, 0, 0.4, 0.23, 2.32, red)
    for (const d of [-1, 1]) beam([x, 4.28, d * 1.04], [x, 5.14, -d * 1.04], 0.14, wine)
    // Paired catenaries and equal-spacing vertical suspenders.
    const front = side * 1.01
    const point = (i: number): Point => [(i * 2.12) / 7, 3.48 + 2.12 * (i / 7) ** 2, front]
    for (let i = -7; i < 7; i++) {
      beam(point(i), point(i + 1), 0.112, ivory)
      if (i !== -7) {
        const [dx, dy] = point(i)
        b(dx, 2.17, front, 0.047, dy - 2.17, 0.047, 0xffbb4c)
      }
    }
    for (const d of [-1, 1]) {
      beam([2.12 * d, 5.6, front], [3.29 * d, 2.22, front], 0.105, ivory)
      b(3.24 * d, 0.26, front, 0.36, 1.6, 0.5, 0x506878)
      b(3.24 * d, 2.16, front, 0.37, 0.28, 0.32, honey)
    }
  }
  const cabin = batch()
  cabin.add(0, 0, 0, 1.66, 0.21, 0.74, ink)
  cabin.add(0, 0.2, 0, 1.74, 0.42, 0.85, 0xffab20)
  cabin.add(0, 0.62, 0, 1.54, 0.45, 0.82, ivory)
  cabin.add(0, 1.07, 0, 1.74, 0.16, 0.95, teal)
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) cabin.add(i * 0.49, 0.665, s * 0.42, 0.39, 0.33, 0.047, 0x2999bc)
    cabin.add(0.78 * s, 0.665, 0, 0.063, 0.33, 0.65, ice)
    cabin.add(0.82 * s, 0.39, 0, 0.13, 0.12, 0.52, sun)
    cabin.add(0.5 * s, 0.015, 0, 0.28, 0.23, 0.86, ink)
  }
  const train = cabin.bake()
  const tug = batch()
  tug.add(0, 0, 0, 0.94, 0.22, 1.29, ink)
  tug.add(0, 0.22, 0, 0.98, 0.12, 1.32, red)
  tug.add(0, 0.34, 0.09, 0.71, 0.42, 0.78, ivory)
  tug.add(0, 0.47, 0.494, 0.55, 0.2, 0.05, blue)
  tug.add(0, 0.76, 0.09, 0.88, 0.13, 0.85, sun)
  tug.add(0, 0.84, -0.24, 0.21, 0.24, 0.21, ink)
  const boat = tug.bake()
  root.add(scene.bake(), train, boat)
  return {
    root,
    animate(time) {
      train.position.set(2.48 * Math.sin(0.78 * time), 2.28, 0)
      boat.position.set(0.22 * Math.sin(time), 0.25 + 0.035 * Math.sin(2.4 * time), 1.66 * Math.cos(0.56 * time))
      boat.rotation.z = 0.052 * Math.sin(2.37 * time)
    },
  }
}

export function sightseeing(day: number): Model {
  const model = [observatory, compass, greenhouse, bridge][day]()
  model.animate(0)
  return model
}
