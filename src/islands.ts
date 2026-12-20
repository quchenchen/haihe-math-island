import * as T from 'three'
import { makeLandmark } from './landmarks'
import { seed } from './sky'

const geom = new T.BoxGeometry()
const matte = new T.MeshLambertMaterial()
const solid = new T.MeshBasicMaterial()
export class Bricks {
  entries: [T.Matrix4, number][] = []
  add(x: number, y: number, z: number, w: number, h: number, d: number, color: number, angle = 0) {
    const mat = new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w, h, d))
    mat.setPosition(x, y + h / 2, z)
    this.entries.push([mat, color])
  }
  bake(shadow = true) {
    const mesh = new T.InstancedMesh(geom, shadow ? matte : solid, this.entries.length)
    this.entries.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, new T.Color(c))
    })
    mesh.castShadow = mesh.receiveShadow = shadow
    mesh.computeBoundingSphere()
    return mesh
  }
}
type Add = Bricks['add']
export const tree = (b: Add, x: number, z: number, s: number, v: number, y = 0.78) => {
  const palette = [
    [0x18854d, 0x44b641, 0x87db38],
    [0x16765c, 0x26aa66, 0x5ed14b],
    [0x549929, 0x89c328, 0xc0e037],
  ][v % 3]
  b(x, y, z, 0.29 * s, 1.55 * s, 0.29 * s, 0x995228)
  for (const sign of [-1, 1]) {
    b(x + sign * 0.18 * s, y, z, 0.22 * s, 0.18 * s, 0.32 * s, 0x834628)
  }
  if (v % 2 === 1) {
    for (let i = 0; i < 3; i++)
      b(x, y + (0.68 + i * 0.54) * s, z, (1.37 - i * 0.35) * s, 0.76 * s, (1.4 - i * 0.38) * s, palette[i])
  } else {
    b(x, y + 1.02 * s, z, 1.34 * s, 1.22 * s, 1.29 * s, palette[0])
    b(x - 0.11 * s, y + 1.29 * s, z, 1.47 * s, 0.9 * s, 1.48 * s, palette[1])
    b(x - 0.22 * s, y + 2.19 * s, z, 0.86 * s, 0.34 * s, 0.94 * s, palette[2])
    b(x + 0.55 * s, y + 1.07 * s, z + 0.38 * s, 0.8 * s, 0.91 * s, 0.95 * s, palette[1])
    b(x - 0.68 * s, y + 1.11 * s, z - 0.2 * s, 0.76 * s, 0.69 * s, 0.92 * s, palette[1])
  }
}
export const flower = (b: Add, x: number, y: number, z: number, col: number, s = 1) => {
  b(x, y, z, 0.053 * s, 0.21 * s, 0.053 * s, 0x298e42)
  b(x, y + 0.17 * s, z, 0.182 * s, 0.15 * s, 0.162 * s, col)
  b(x, y + 0.225 * s, z + 0.082 * s, 0.085 * s, 0.065 * s, 0.015 * s, 0xffeb6c)
}
export function lantern(b: Add, x: number, z: number, base: number) {
  b(x, base, z, 0.21, 0.18, 0.21, 0x3d5960)
  b(x, base + 0.18, z, 0.09, 0.99, 0.09, 0x3e4c5c)
  b(x, base + 1.17, z, 0.29, 0.08, 0.29, 0x183854)
  b(x, base + 1.25, z, 0.23, 0.33, 0.23, 0xffdb58)
  b(x, base + 1.58, z, 0.36, 0.09, 0.36, 0x34445b)
  b(x, base + 1.67, z, 0.2, 0.09, 0.2, 0x1a5367)
}
function dock(b: Add, x: number, z: number, w: number, depth: number) {
  const boards = Math.round(depth / 0.35)
  b(x, 0.23, z, w, 0.22, depth, 0x743e26)
  for (let i = 0; i < boards; i++) {
    b(
      x,
      0.44,
      z - depth / 2 + ((i + 0.5) * depth) / boards,
      w + 0.025,
      0.15,
      depth / boards - 0.019,
      [0xe6964f, 0xeea45a, 0xf8b669, 0xf1a052][i % 4],
    )
  }
  for (const s of [-1, 1])
    for (let i = 0; i <= 2; i++) {
      let a = x + s * (w / 2 - 0.05),
        j = z - depth / 2 + 0.17 + ((depth - 0.34) * i) / 2
      b(a, -0.025, j, 0.224, 0.83, 0.224, 0x783f28)
      b(a, 0.805, j, 0.26, 0.08, 0.26, 0xffcf85)
      b(a, 0.665, j, 0.24, 0.066, 0.24, 0xf6e4af)
    }
}
export function island(i: number) {
  const group = new T.Group(),
    blocks = new Bricks(),
    foam = new Bricks()
  const b = blocks.add.bind(blocks),
    f = foam.add.bind(foam)
  const rand = seed(2322 + i * 5)
  // Cut the shoreline in courses so the turf, sandstone and shallows all read at a distance.
  const slices = [5.4, 7.4, 8.7, 9.3, 9.3, 9.3, 8.7, 7.5, 5.9]
  slices.forEach((w, j) => {
    const z = (j - 4) * 0.65,
      x = j < 3 ? (i === 0 ? -0.22 : 0.19) : 0
    f(x, -0.1, z, w + 1.2, 0.016, 0.65 + 1.03, 0x2dcbbb)
    f(x, -0.071, z, w + 0.86, 0.02, 0.65 + 0.75, 0x89f9e1)
    f(x, -0.04, z, w + 0.56, 0.018, 0.65 + 0.46, 0xe1ffed)
    b(x, 0, z, w + 0.29, 0.19, 0.65 + 0.25, 0xe2a554)
    b(x, 0.18, z, w + 0.12, 0.29, 0.65 + 0.11, 0xffcd70)
    b(x, 0.47, z, w, 0.18, 0.65, 0xac6935)
    b(x, 0.65, z, w + 0.03, 0.13, 0.65, 0x89cf34)
    for (const s of [-1, 1]) {
      if (rand() < 0.66) b(x + (w / 2 - 0.35) * s, 0.78, z, 0.67, 0.02, 0.62, 0xb9db42)
      if (rand() < 0.5) b(x + s * (w / 2 + 0.35), 0.01, z, 0.34, 0.21, 0.26, 0xc5bba0)
    }
  })
  const landmark = makeLandmark(i)
  landmark.position.set(i === 0 ? -0.52 : i === 1 ? 0.18 : 0.27, 0.78, -0.82)
  landmark.rotation.y = [0.22, -0.16, -0.268][i]
  group.add(landmark)
  // Trees frame the landmarks instead of obscuring entrances.
  const groves = [
    [
      [-3.25, -1.04, 1.29, 1],
      [-3.78, 0.46, 0.81, 2],
      [2.16, -1.84, 1.19, 0],
      [3.52, -0.59, 1.02, 1],
      [3.02, 0.6, 0.86, 2],
    ],
    [
      [-3.34, -0.75, 1.17, 0],
      [-3.9, 0.24, 0.79, 1],
      [3.63, -0.77, 1.05, 1],
      [3.33, 0.28, 0.79, 2],
    ],
    [
      [-3.16, -1.15, 1.08, 0],
      [-3.56, 0.15, 0.92, 1],
      [3.27, -0.55, 1.18, 0],
      [3.45, 0.72, 0.77, 1],
    ],
  ]
  for (const [x, z, s, v] of groves[i]) tree(b, x, z, s, v)
  for (let t = 0; t < 42; t++) {
    const x = (rand() < 0.5 ? -1 : 1) * (2.02 + rand() * 1.62),
      z = 0.69 + rand() * 1.46
    if (t % 5 === 0) b(x, 0.78, z, 0.37, 0.19 + rand() * 0.26, 0.42, t % 2 ? 0x52be35 : 0x299b48)
    else if (t % 3 === 0) b(x, 0.78, z, 0.14, 0.125, 0.1, 0x70ae20)
    else flower(b, x, 0.78, z, [0xff582b, 0xffcc1f, 0xffffff, 0xff7180][t % 4])
  }
  for (let sign of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      let p = sign * (2.24 + j * 0.54)
      b(p, 0.78, 2.045, 0.115, 0.52, 0.13, 0xe0a25e)
      b(p, 0.925, 2.03, 0.6, 0.1, 0.11, 0xffc67a)
      b(p, 1.17, 2.03, 0.6, 0.1, 0.11, 0xffce82)
    }
    lantern(b, sign * 1.99, 1.72, 0.78)
  }
  // Passenger apron, steps, and a T-shaped wooden landing.
  b(0, 0.78, 1.69, 3.88, 0.037, 1.98, 0xffdb97)
  for (let k = 0; k < 6; k++) {
    b(0, 0.814, 0.96 + k * 0.307, 3.74, 0.009, 0.28, k % 2 ? 0xffdf97 : 0xffdc93)
  }
  b(0, 0.6, 2.76, 2.49, 0.205, 0.46, 0xdba661)
  dock(b, 0, 3.53, 2.75, 1.33)
  group.add(foam.bake(false), blocks.bake())
  return group
}

export function headland(side: number) {
  const group = new T.Group(),
    blocks = new Bricks(),
    foam = new Bricks()
  const b = blocks.add.bind(blocks),
    f = foam.add.bind(foam)
  const rand = seed(4812 + side)
  for (let j = 0; j < 13; j++) {
    const w = Math.min(14, 2 + Math.floor(j * 1.65) + rand())
    const x = side * (4 - w / 2)
    const z = j * 0.72
    f(x, -0.09, z, w + 1.2, 0.01, 1.66, 0x65efd2)
    f(x, -0.07, z, w + 0.62, 0.01, 1.34, 0xd8fff4)
    b(x, 0, z, w + 0.33, 0.31, 1, 0xffcb70)
    b(x, 0.31, z, w, 0.26, 0.72, 0xbf7c3f)
    b(x, 0.57, z, w, 0.21, 0.72, 0x97d83b)
    if (j > 2) {
      const s = x - side * (w / 2 - 1)
      if (j % 2 === 0) tree(b, s, z, 0.82 + rand() * 0.68, j % 5)
      for (let k = 0; k < 6; k++)
        flower(b, s + side * rand() * 1.5, 0.78, z + rand(), [0xfffbe0, 0xff6336, 0xffcb1c][k % 3], 1.35)
    }
  }
  tree(b, side * 0.84, 1.26, 1.24, 0)
  group.add(foam.bake(false), blocks.bake())
  return group
}

export function buoy(color: number) {
  const v = new Bricks(),
    b = v.add.bind(v)
  b(0, 0, 0, 0.43, 0.18, 0.43, color)
  b(0, 0.18, 0, 0.29, 0.28, 0.29, 0xfff7e9)
  b(0, 0.46, 0, 0.24, 0.27, 0.24, color)
  b(0, 0.73, 0, 0.12, 0.105, 0.12, 0xfff4b5)
  return v.bake()
}
