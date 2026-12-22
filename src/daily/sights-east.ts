import { Group, Matrix4 } from 'three'
import { Bricks } from '../islands'

const wood = 0x884526,
  brass = 0xffb736,
  cream = 0xffefbe,
  ink = 0x233e5b,
  red = 0xe84b36
const jade = 0x148472,
  mint = 0x8fd74a,
  teal = 0x22b6b4,
  blue = 0x245495
const signs = [-1, 1]

// Rotate a solid around the hub, in the facade plane rather than on the ground.
function spoke(
  m: Bricks,
  angle: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
) {
  m.add(x, y, z, w, h, d, c)
  m.entries[m.entries.length - 1][0].premultiply(new Matrix4().makeRotationZ(angle))
}

function gear(radius: number, teeth: number, color: number) {
  const m = new Bricks()
  const b = m.add.bind(m)
  for (let i = 0; i < teeth; i++) {
    const a = (2 * Math.PI * i) / teeth
    spoke(m, a, 0, radius * 0.67, 0, (5.5 * radius) / teeth, 0.22 * radius, 0.18, color)
    spoke(m, a, 0, radius * 0.83, 0, (2.6 * radius) / teeth, 0.18 * radius, 0.18, color)
    if (i % 2 === 0) spoke(m, a, 0, 0, -0.02, 0.12 * radius, 0.74 * radius, 0.14, color)
  }
  b(0, -0.21 * radius, 0.01, 0.42 * radius, 0.42 * radius, 0.23, ink)
  b(0, -0.1 * radius, 0.16, 0.2 * radius, 0.2 * radius, 0.08, cream)
  return m.bake()
}

function windmill(root: Group, b: Bricks['add']) {
  b(0, 0, -0.31, 6.05, 0.38, 3.75, 0x526880)
  b(0, 0.38, -0.31, 5.86, 1.84, 3.42, 0xb85532)
  b(0, 2.22, -0.31, 6.2, 0.22, 3.68, ink)
  b(0, 2.44, -0.31, 5.89, 0.22, 3.45, brass)
  for (const side of signs) {
    for (const x of [0.83, 2.75]) b(x * side, 0.38, 1.45, 0.18, 1.88, 0.23, wood)
    for (let i = 0; i < 3; i++) b(side * (1.32 + i * 0.46), 0.69, 1.411, 0.35, 1.28, 0.07, ink)
    for (const z of [-1.63, 0.91]) b(side * 2.94, 0.36, z, 0.16, 1.9, 0.2, cream)
    for (let i = 0; i < 4; i++) b(side * 2.32, 2.66 + i * 0.27, -0.94, 0.61, 0.27, 0.62, i % 2 ? cream : 0xc74730)
    b(side * 2.32, 3.73, -0.94, 0.8, 0.17, 0.82, wood)
  }
  b(0, 0.38, 1.47, 1.24, 1.54, 0.19, ink)
  for (const s of signs) b(s * 0.27, 0.39, 1.59, 0.5, 1.38, 0.09, teal)
  b(0, 0.17, 1.88, 1.4, 0.21, 0.61, 0xe8b181)
  for (let i = 0; i < 4; i++) {
    b(0, 2.66 + i * 0.84, -0.35, 3.52 - i * 0.34, 0.84, 3.14 - i * 0.27, cream)
    b(0, 2.66 + i * 0.84, -0.35, 3.62 - i * 0.34, 0.13, 3.24 - i * 0.27, i % 2 ? wood : red)
  }
  for (let i = 0; i < 5; i++) b(0, 6 + i * 0.32, -0.35, 3.2 - i * 0.56, 0.33, 3 - i * 0.54, i % 2 ? 0xd73534 : red)
  b(0, 7.61, -0.35, 0.23, 0.54, 0.23, brass)
  b(0, 5.16, 0.92, 0.54, 0.54, 2, wood)
  const sails = new Bricks()
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * i) / 2
    spoke(sails, a, 0, 0, 0, 0.17, 3.02, 0.16, wood)
    spoke(sails, a, 0.4, 0.75, -0.02, 0.7, 2.25, 0.095, i % 2 ? 0xffe891 : cream)
    for (let j = 0; j < 5; j++) spoke(sails, a, 0.4, 0.75 + j * 0.54, 0.06, 0.78, 0.075, 0.11, 0xb96b2e)
    spoke(sails, a, 0.74, 0.75, 0.05, 0.09, 2.22, 0.11, wood)
    spoke(sails, a, 0.37, 2.58, 0.048, 0.61, 0.29, 0.03, i % 2 ? red : teal)
  }
  sails.add(0, -0.36, 0.13, 0.72, 0.72, 0.33, red)
  sails.add(0, -0.2, 0.34, 0.4, 0.4, 0.16, brass)
  const rotor = sails.bake(),
    left = gear(0.87, 12, brass),
    right = gear(0.74, 10, 0x66ddd9)
  rotor.position.set(0, 5.43, 1.91)
  left.position.set(-1.76, 1.3, 1.78)
  right.position.set(1.76, 1.3, 1.78)
  root.add(rotor, left, right)
  return (t: number) => {
    rotor.rotation.z = 0.28 - t * 0.57
    left.rotation.z = t * 1.14
    right.rotation.z = -t * 1.368
  }
}

function market(root: Group, b: Bricks['add']) {
  b(0, 0, -0.45, 6.12, 0.28, 3.62, wood)
  b(0, 0.28, -0.99, 5.93, 2.95, 2.11, 0xeaad65)
  b(0, 1, 0.13, 5.63, 1.84, 0.16, 0x234d50)
  for (const s of signs) {
    for (const z of [-1.99, 1.7]) b(s * 2.91, 0.16, z, 0.22, 3.07, 0.22, wood)
    b(s * 2.91, 1.96, 1.72, 0.3, 0.36, 0.28, brass)
  }
  b(0, 3.2, -0.55, 6.35, 0.24, 3.53, jade)
  b(0, 3.44, -0.55, 5.98, 0.28, 3.24, mint)
  b(0, 3.72, -0.55, 5.44, 0.21, 2.96, 0x43a850)
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.59,
      color = i % 2 ? cream : jade
    for (let j = 0; j < 4; j++) b(x, 3.17 - j * 0.16, 0.6 + j * 0.45, 0.588, 0.22, 0.48, color)
    b(x, 2.34, 2.13, 0.58, 0.41, 0.13, color)
    b(x, 2.23, 2.13, 0.41, 0.12, 0.13, color)
    b(x * 0.74, 1.34, 0.34, 0.26, 0.55, 0.24, i % 2 ? mint : brass)
    b(x * 0.74, 1.88, 0.34, 0.29, 0.1, 0.27, red)
  }
  b(0, 1.2, 0.35, 5.2, 0.14, 0.51, wood)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.34
    b(x, 0.05, 1.57, 1.28, 0.98, 1.13, 0xab5b2c)
    for (const h of [0.22, 0.54, 0.86]) b(x, h, 2.15, 1.31, 0.18, 0.12, 0xeab468)
    for (let j = 0; j < 6; j++) {
      const px = x + ((j % 3) - 1) * 0.38,
        pz = 1.31 + Math.floor(j / 3) * 0.48
      b(px, 1, pz, 0.33, 0.32, 0.34, [red, mint, 0xff9b22, 0x46b557][i])
      b(px + 0.06, 1.3, pz, 0.14, 0.13, 0.13, jade)
    }
  }
  // Celadon teapot, hollow handle on the right, raised spout on the left.
  for (const [y, w, h, c] of [
    [3.93, 1.7, 0.22, jade],
    [4.15, 2.54, 0.42, teal],
    [4.57, 3, 0.95, 0x53d3bb],
    [5.52, 2.52, 0.39, teal],
    [5.91, 1.81, 0.2, jade],
    [6.11, 2.21, 0.22, brass],
    [6.33, 1.58, 0.18, jade],
    [6.51, 0.52, 0.37, brass],
  ]) {
    b(0, y, -0.34, w, h, w * 0.55, c)
  }
  for (const dy of [4.56, 5.62]) b(1.9, dy, -0.34, 1.24, 0.29, 0.42, jade)
  b(2.43, 4.75, -0.34, 0.32, 0.95, 0.42, jade)
  for (let i = 0; i < 4; i++) b(-1.67 - i * 0.33, 4.66 + i * 0.32, -0.34, 0.66, 0.58, 0.55, teal)
  b(-2.72, 6.15, -0.34, 0.76, 0.16, 0.67, brass)
  for (const s of signs) b(s * 0.22, 4.76, 0.51, 0.3, 0.52, 0.07, cream)
  b(0, 4.87, 0.53, 0.64, 0.28, 0.06, cream)
  const steam = new Bricks()
  for (let i = 0; i < 4; i++) steam.add((i % 2) * 0.22, i * 0.34, 0, 0.18 + i * 0.046, 0.22, 0.2, 0xfff8e2)
  const vapor = steam.bake(false)
  root.add(vapor)
  return (t: number) => vapor.position.set(-2.82 + 0.1 * Math.sin(2 * t), 6.52 + 0.14 * Math.sin(t * 2.4), -0.34)
}

function caravan(root: Group, b: Bricks['add']) {
  const sand = 0xf7bf72,
    clay = 0xd17741,
    lapis = 0x145981
  b(0, 0, -0.2, 6.63, 0.2, 4.36, sand)
  for (const s of signs) {
    const x = s * 2.39
    b(x, 0.2, -0.81, 1.64, 4.49, 2.5, sand)
    for (const y of [0.31, 1.46, 3.81, 4.59]) b(x, y, -0.81, 1.89, 0.21, 2.77, y === 3.81 ? lapis : clay)
    b(x, 2.07, 0.48, 0.81, 1.32, 0.18, lapis)
    b(x, 3.39, 0.48, 0.46, 0.24, 0.18, lapis)
    b(x, 4.8, -0.81, 1.61, 0.48, 1.65, teal)
    b(x, 5.28, -0.81, 1.08, 0.33, 1.1, jade)
    b(x, 5.6, -0.81, 0.22, 0.61, 0.22, brass)
    for (let i = 0; i < 4; i++) {
      b(s * (1.5 - i * 0.11), 3.1 + i * 0.4, -0.83, 0.35 + i * 0.22, 0.41, 1.87, clay)
      b(s * (1.5 - i * 0.22), 3.1 + i * 0.4, 0.13, 0.32, 0.39, 0.18, teal)
    }
    b(s * 2.55, 4.62, 0.61, 0.83, 0.12, 0.6, brass)
    for (let i = 0; i < 4; i++) b(s * (1.77 + i * 0.4), 4.8, 0.39, 0.28, 0.33, 0.26, sand)
  }
  b(0, 4.69, -0.85, 3.61, 1.01, 2.08, sand)
  b(0, 5.39, -0.85, 3.79, 0.35, 2.28, lapis)
  for (let i = -3; i <= 3; i++) b(i * 0.44, 5.07, 0.23, 0.26, 0.25, 0.12, i % 2 ? red : blue)
  for (let i = 0; i < 4; i++)
    b(0, 5.76 + i * 0.39, -0.85, 2.62 - i * 0.44, 0.4, 2.5 - i * 0.42, i === 0 ? blue : teal)
  b(0, 7.32, -0.85, 0.22, 0.77, 0.22, brass)
  b(0, 8.06, -0.85, 0.38, 0.34, 0.38, brass)
  // A Bactrian camel with saddle blankets, two humps and a stepped neck.
  const fur = 0xb8642f,
    ochre = 0xd99245
  for (const sign of signs) {
    const x = sign * 0.97 - 0.46
    for (const z of [1, 1.62]) {
      b(x, 0.2, z, 0.29, 1.18, 0.26, ochre)
      b(x + 0.045, 0.2, z, 0.39, 0.21, 0.34, wood)
    }
    b(sign * 0.65 - 0.45, 2.01, 1.32, 0.9, 0.51, 0.82, ochre)
    b(sign * 0.65 - 0.45, 2.51, 1.32, 0.49, 0.23, 0.58, fur)
  }
  b(-0.45, 1.29, 1.32, 2.98, 0.9, 1.02, ochre)
  b(-0.48, 1.62, 1.84, 1.69, 0.64, 0.13, red)
  for (let i = -2; i <= 2; i++) b(-0.48 + i * 0.33, 1.58, 1.94, 0.19, 0.47, 0.08, i % 2 ? brass : cream)
  for (let i = 0; i < 4; i++) b(0.93 + i * 0.26, 1.62 + i * 0.37, 1.32, 0.65, 0.74, 0.61, ochre)
  b(1.98, 3.18, 1.32, 0.95, 0.66, 0.71, ochre)
  b(2.51, 3.14, 1.32, 0.59, 0.4, 0.65, fur)
  b(1.7, 3.83, 1.32, 0.23, 0.33, 0.34, fur)
  b(2.01, 3.55, 1.71, 0.14, 0.15, 0.11, ink)
  b(2.31, 3.15, 1.32, 0.11, 0.56, 0.76, red)
  b(-2.06, 1.04, 1.31, 0.17, 0.96, 0.18, wood)
  const flags = new Bricks()
  for (const s of signs)
    for (let i = 0; i < 6; i++) {
      flags.add(s * 2.55 - i * 0.035, -0.36 * (i + 1), 0, 0.6, 0.37, 0.15, i % 3 === 1 ? brass : s === 1 ? red : teal)
    }
  const silk = flags.bake()
  silk.position.set(0, 4.68, 0.78)
  root.add(silk)
  return (t: number) => {
    silk.rotation.x = 0.08 * Math.sin(2 * t) - 0.03
  }
}

function cinema(root: Group, b: Bricks['add']) {
  const plum = 0x762747,
    pink = 0xf05863
  b(0, 0, -0.56, 6.44, 0.35, 3.3, ink)
  b(0, 0.35, -0.55, 6.1, 5.75, 2.72, plum)
  b(0, 2.36, 0.9, 6.55, 3.92, 0.37, brass)
  b(0, 2.52, 1.11, 6.16, 3.6, 0.12, 0x152a58)
  for (const s of signs) {
    b(s * 0.66, 0.35, 0.92, 1.19, 1.8, 0.18, teal)
    b(s * 0.66, 0.48, 1.02, 0.93, 1.4, 0.06, blue)
    b(s * 0.17, 1.16, 1.09, 0.09, 0.33, 0.09, brass)
    for (let j = 0; j < 4; j++) b(s * (2.52 - j * 0.18), 0.24 + j * 0.44, 1.23, 0.34, 0.45, 0.83, j % 2 ? red : pink)
  }
  b(0, 2.06, 1.33, 6.89, 0.38, 1.57, red)
  for (let i = -8; i <= 8; i++) b(i * 0.394, 2.13, 2.13, 0.18, 0.19, 0.08, cream)
  b(0, 6.23, 0, 6.6, 0.32, 2.49, ink)
  for (let i = -7; i <= 7; i++) b(i * 0.42, 6.28, 1.28, 0.22, 0.17, 0.1, cream)
  // Popcorn at the box office, two reels on the roof.
  for (let i = -2; i <= 2; i++) b(-2.04 + i * 0.22, 0.09, 1.96, 0.22, 1.25, 0.73, i % 2 ? cream : red)
  for (let i = 0; i < 10; i++)
    b(
      -2.04 + ((i % 5) - 2) * 0.24,
      1.33 + 0.26 * Math.floor(i / 5),
      1.95,
      0.28,
      0.27 + (i % 3) * 0.09,
      0.64,
      i % 2 ? 0xffdc6c : cream,
    )
  const reel = new Bricks()
  reel.add(0, -0.64, 0, 1.31, 1.28, 0.53, ink)
  for (let j = 0; j < 8; j++) spoke(reel, (j * Math.PI) / 4, 0, 0.49, 0, 0.66, 0.34, 0.53, ink)
  for (let j = 0; j < 6; j++) spoke(reel, (j * Math.PI) / 3, 0, 0.35, 0.29, 0.22, 0.25, 0.1, cream)
  reel.add(0, -0.13, 0.32, 0.26, 0.26, 0.12, brass)
  const wheel = reel.bake(),
    twin = wheel.clone()
  wheel.position.set(-0.94, 7.29, 0)
  twin.position.set(0.94, 7.29, 0)
  for (let i = -7; i <= 7; i++) {
    const h = 0.25 + 0.12 * (((i + 8) * 13) % 5)
    b(i * 0.38, 2.57, 1.21, 0.37, h, 0.08, 0x375c9e)
    b(i * 0.38, 2.67, 1.27, 0.1, 0.12, 0.04, brass)
    if (i % 2 === 0) b(i * 0.38, 5.41 + 0.2 * Math.cos(i), 1.22, 0.11, 0.11, 0.11, cream)
  }
  root.add(wheel, twin)
  const balloon = new Bricks()
  for (const s of signs) {
    balloon.add(s * 0.3, -0.38, 0, 0.3, 0.9, 0.13, red)
    balloon.add(s * 0.14, -0.71, 0, 0.05, 0.38, 0.08, cream)
  }
  balloon.add(0, -0.5, 0, 0.35, 1.16, 0.14, brass)
  balloon.add(0, -0.92, 0, 0.39, 0.23, 0.12, 0xb96d35)
  const air = balloon.bake(false)
  root.add(air)
  return (t: number) => {
    wheel.rotation.z = t * 0.8
    twin.rotation.z = -t * 0.8
    air.position.set(2.19 * Math.sin(0.53 * t), 4.48 + 0.28 * Math.sin(1.39 * t), 1.42)
  }
}

export function sightseeingEast(day: number): { root: Group; animate: (time: number) => void } {
  const root = new Group()
  const still = new Bricks()
  const animate = [windmill, market, caravan, cinema][day - 4](root, still.add.bind(still))
  root.add(still.bake())
  animate(0)
  return { root, animate }
}
