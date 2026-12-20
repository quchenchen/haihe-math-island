import * as THREE from 'three'

/** A block is positioned by the centre of its footprint and the bottom of the block. */
type Block = (
  color: number,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  roll?: number,
  yaw?: number,
) => void

const ink = 0x20374e,
  steel = 0x34536b,
  slate = 0x547087
const ivory = 0xfff4d2,
  chalk = 0xfffcf2,
  sand = 0xeacba0
const gold = 0xffb932,
  sun = 0xffe58b,
  glass = 0x6dccdf
const crimson = 0xcf3633,
  tomato = 0xf04a34,
  ruby = 0x922b32

// A facade's local z points out of the building. Use the same joinery on all sides.
function side(block: Block, x: number, z: number, angle = 0): Block {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return (color, u, y, v, width, height, depth, roll = 0, yaw = 0) =>
    block(color, x + u * c + v * s, y, z - u * s + v * c, width, height, depth, roll, yaw + angle)
}

// Slice a stepped round cross-section into five non-overlapping rectangular courses.
function course(b: Block, color: number, y: number, radius: number, h: number) {
  b(color, 0, y, 0, 2 * radius, h, 1.06 * radius)
  for (const s of [-1, 1]) {
    b(color, 0, y, s * 0.68 * radius, 1.66 * radius, h, 0.3 * radius)
    b(color, 0, y, s * 0.915 * radius, 1.06 * radius, h, 0.17 * radius)
  }
}

function bush(b: Block, x: number, z: number, size: number, flower: number) {
  const p = side(b, x, z)
  p(0x297e54, 0, 0, 0, size * 0.9, size * 0.46, size * 0.72)
  p(0x54b94c, -0.1 * size, 0.24 * size, 0, size * 0.8, 0.46 * size, 0.82 * size)
  p(0x87cf45, 0.26 * size, 0.2 * size, 0.15 * size, 0.55 * size, 0.32 * size, 0.63 * size)
  p(0xabe454, -0.2 * size, 0.7 * size, -0.1 * size, 0.47 * size, 0.13 * size, 0.47 * size)
  p(flower, -0.22 * size, 0.47 * size, 0.42 * size, 0.19 * size, 0.17 * size, 0.14 * size)
  p(flower, 0.32 * size, 0.52 * size, 0.25 * size, 0.18 * size, 0.13 * size, 0.17 * size)
}

function lighthouse(b: Block) {
  // Stepped stone foot and alternating whitewash and scarlet daymarks.
  course(b, steel, 0, 1.17, 0.17)
  course(b, slate, 0.17, 1.12, 0.1)
  course(b, sand, 0.27, 1.06, 0.1)
  course(b, ivory, 0.37, 1.01, 0.79)
  course(b, crimson, 1.16, 0.978, 0.12)
  course(b, tomato, 1.28, 0.962, 0.39)
  course(b, chalk, 1.67, 0.91, 0.61)
  course(b, crimson, 2.28, 0.873, 0.11)
  course(b, tomato, 2.39, 0.856, 0.4)
  course(b, ivory, 2.79, 0.805, 0.42)
  // Entry steps, painted timber door and tiny weather hood.
  b(sand, 0, 0, 1.4, 0.91, 0.11, 0.41)
  b(ivory, 0, 0.11, 1.26, 0.84, 0.11, 0.28)
  b(chalk, 0, 0.22, 1.16, 0.75, 0.11, 0.25)
  b(ink, 0, 0.33, 1.018, 0.61, 0.82, 0.13)
  b(0x107c92, 0, 0.34, 1.09, 0.45, 0.71, 0.05)
  b(ink, 0, 0.71, 1.118, 0.31, 0.26, 0.04)
  b(sun, 0, 0.75, 1.145, 0.23, 0.18, 0.03)
  b(ink, 0, 0.75, 1.164, 0.032, 0.18, 0.02)
  b(gold, 0.145, 0.56, 1.15, 0.075, 0.073, 0.075)
  b(ruby, 0, 1.09, 1.12, 0.81, 0.085, 0.45)
  b(tomato, 0, 1.175, 1.1, 0.7, 0.075, 0.39)
  // Recessed windows are flush to the changing tower radius.
  for (let i = 0; i < 4; i++) {
    const wall = side(b, 0, 0, (i * Math.PI) / 2)
    const windows =
      i % 2
        ? [
            [0.55, 1.01],
            [1.82, 0.91],
            [2.83, 0.805],
          ]
        : [[1.8, 0.91]]
    for (const [y, r] of windows) {
      wall(steel, 0, y, r + 0.006, 0.27, 0.32, 0.065)
      wall(glass, 0, y + 0.05, r + 0.045, 0.145, 0.22, 0.035)
      wall(0xd7f9fc, 0, y + 0.18, r + 0.066, 0.145, 0.07, 0.02)
      wall(sand, 0, y - 0.038, r + 0.048, 0.36, 0.07, 0.14)
    }
    for (const s of [-1, 1]) {
      wall(steel, s * 0.39, 3.04, 0.89, 0.13, 0.22, 0.23)
    }
  }
  // The dark catwalk, cream rim and eight-sided safety railing silhouette the lantern.
  course(b, ink, 3.19, 1.015, 0.11)
  course(b, ivory, 3.3, 1.155, 0.1)
  course(b, steel, 3.4, 1.17, 0.055)
  const railRadius = 1.056
  for (let i = 0; i < 8; i++) {
    const face = side(b, 0, 0, (i * Math.PI) / 4)
    const halfSpan = railRadius * Math.tan(Math.PI / 8)
    face(ink, -halfSpan, 3.455, railRadius, 0.065, 0.365, 0.065)
    face(ink, 0, 3.775, railRadius, halfSpan * 2 + 0.015, 0.056, 0.056)
    face(steel, 0, 3.595, railRadius, halfSpan * 2, 0.032, 0.032)
  }
  course(b, ink, 3.455, 0.69, 0.115)
  course(b, gold, 3.57, 0.61, 0.07)
  b(0xffb541, 0, 3.64, 0, 1.02, 0.57, 1.02)
  for (let i = 0; i < 4; i++) {
    const light = side(b, 0, 0, (i * Math.PI) / 2)
    light(0xffe67e, 0, 3.67, 0.518, 0.91, 0.5, 0.045)
    light(0xfff9c3, -0.14, 3.7, 0.546, 0.36, 0.44, 0.02)
    light(ink, 0.51, 3.62, 0.51, 0.105, 0.62, 0.105)
    light(steel, 0, 3.625, 0.562, 0.045, 0.61, 0.045)
  }
  course(b, ink, 4.2, 0.76, 0.1)
  course(b, ruby, 4.3, 0.9, 0.095)
  course(b, tomato, 4.395, 0.815, 0.13)
  course(b, crimson, 4.525, 0.63, 0.135)
  course(b, tomato, 4.66, 0.445, 0.12)
  course(b, ruby, 4.78, 0.24, 0.09)
  b(gold, 0, 4.87, 0, 0.15, 0.2, 0.15)
  b(sun, 0, 5.07, 0, 0.11, 0.075, 0.11)
  bush(b, -1.32, 0.1, 0.82, gold)
  bush(b, 1.33, -0.27, 0.74, tomato)
  bush(b, 1.15, 0.67, 0.64, ivory)
  bush(b, -0.95, 0.92, 0.53, tomato)
  b(slate, -1.1, 0, -0.86, 0.51, 0.29, 0.37)
  b(0x93a8ad, 1.57, 0, 0.35, 0.29, 0.25, 0.32)
}

function sash(b: Block, x: number, y: number, w: number, h: number, warm = false) {
  b(ivory, x, y, 0.024, w, h, 0.115)
  b(ink, x, y + 0.08, 0.089, w - 0.13, h - 0.16, 0.052)
  b(warm ? 0xffbf62 : 0x368ea6, x, y + 0.11, 0.119, w - 0.19, h - 0.22, 0.03)
  b(warm ? 0xffe795 : 0x83d4df, x, y + h * 0.5, 0.142, w - 0.19, h * 0.5 - 0.11, 0.022)
  b(steel, x, y + h * 0.49, 0.164, w - 0.16, 0.046, 0.046)
  b(steel, x, y + 0.08, 0.164, 0.048, h - 0.16, 0.046)
  b(chalk, x, y - 0.025, 0.075, w + 0.12, 0.084, 0.22)
  b(sand, x, y + h - 0.018, 0.085, w + 0.09, 0.078, 0.18)
}

function factory(b: Block) {
  const brick = 0xc35332,
    fire = 0xdd7142,
    seam = 0x923d30,
    tile = 0xe86632
  // A pair of adjoining weaving halls and a narrower service bay.
  b(0x784944, 0, 0, 0, 4.89, 0.22, 2.31)
  b(brick, -0.24, 0.22, 0, 4.34, 1.56, 2.24)
  b(fire, 2.185, 0.22, -0.045, 0.52, 1.22, 2.13)
  b(seam, 2.19, 1.44, -0.045, 0.72, 0.1, 2.39)
  b(steel, 2.19, 1.54, -0.045, 0.72, 0.08, 2.39)
  for (const sx of [-1, 1]) {
    const f = side(b, 0, 1.12 * sx, sx === 1 ? 0 : Math.PI)
    for (const x of [-2.31, -0.24, 1.83]) {
      f(fire, x * sx, 0.21, 0.032, 0.18, 1.55, 0.18)
      f(sand, x * sx, 0.23, 0.055, 0.255, 0.15, 0.22)
      f(ivory, x * sx, 1.59, 0.055, 0.26, 0.14, 0.225)
    }
    // Bright individual brick headers keep the wall legible at map scale.
    for (const x of [-2.12, -0.59, 0.12, 1.59]) {
      for (let row = 0; row < 4; row++) {
        f(row % 2 ? fire : seam, (x + (row % 2) * 0.049) * sx, 0.43 + row * 0.31, 0.016, 0.15, 0.075, 0.045)
      }
    }
  }
  for (const x of [-1.325, 0.845]) {
    const gable = side(b, x, 0)
    // Seven stepped tapered courses make the twin industrial rooflines.
    for (let level = 0; level < 7; level++) {
      const y = 1.77 + level * 0.126
      const width = 2.17 - level * 0.3
      gable(fire, 0, y, 0, width, 0.126, 2.23)
      for (const s of [-1, 1]) {
        const xOffset = s * (width / 2 - 0.068)
        gable(level % 2 ? 0xc84926 : tile, xOffset, y + 0.016, 0, 0.197, 0.15, 2.65)
        for (const d of [-1, 1]) {
          gable(ivory, xOffset, y - 0.025, 1.257 * d, 0.197, 0.085, 0.168)
          gable(0xff8c45, xOffset, y + 0.1, 1.31 * d, 0.197, 0.067, 0.073)
        }
        for (const z of [-0.81, 0, 0.81]) {
          gable(0xff9141, xOffset, y + 0.165, z, 0.19, 0.026, 0.049)
        }
      }
    }
    gable(seam, 0, 2.623, 0, 0.25, 0.105, 2.725)
    gable(0xff8942, 0, 2.728, 0, 0.15, 0.063, 2.75)
    for (const d of [-1, 1]) {
      const face = side(gable, 0, 1.12 * d, d === 1 ? 0 : Math.PI)
      face(sand, 0, 1.66, 0.039, 2.13, 0.089, 0.145)
      face(ivory, 0, 1.887, 0.05, 0.48, 0.4, 0.13)
      face(ink, 0, 1.95, 0.121, 0.35, 0.273, 0.047)
      for (const dy of [1.998, 2.083, 2.168]) face(slate, 0, dy, 0.157, 0.35, 0.035, 0.04)
      if (d === -1 || x < 0) {
        for (const s of [-1, 1]) sash(face, 0.369 * s, 0.435, 0.671, 1.035)
      } else {
        // Large blue-green sliding doors under a deep lintel.
        face(ivory, 0, 0.19, 0.065, 1.4, 1.32, 0.17)
        face(ink, 0, 0.19, 0.16, 1.23, 1.205, 0.075)
        for (const s of [-1, 1]) {
          face(0x146675, s * 0.285, 0.2, 0.21, 0.523, 1.135, 0.058)
          face(0x519fac, s * 0.285, 0.91, 0.24, 0.415, 0.318, 0.026)
          face(ink, s * 0.285, 1.05, 0.258, 0.42, 0.045, 0.025)
          face(ink, s * 0.285, 0.91, 0.258, 0.042, 0.32, 0.026)
          face(0x208491, s * 0.285, 0.255, 0.26, 0.062, 0.74, 0.045, -s * 0.555)
          face(gold, s * 0.083, 0.73, 0.25, 0.05, 0.119, 0.045)
        }
        face(steel, 0, 1.45, 0.135, 1.6, 0.098, 0.38)
        face(slate, 0, 1.545, 0.107, 1.5, 0.058, 0.305)
        face(sand, 0, 0, 0.16, 1.56, 0.105, 0.43)
        face(ivory, 0, 0.105, 0.13, 1.36, 0.095, 0.36)
      }
    }
  }
  for (const s of [-1, 1]) {
    const wall = side(b, s < 0 ? -2.41 : 2.445, 0, (s * Math.PI) / 2)
    for (const k of [-1, 0, 1]) sash(wall, k * 0.695, 0.46, 0.52, s < 0 ? 0.94 : 0.75)
  }
  // Corbelled chimney, brick courses, white bands and an open square flue.
  const stack = side(b, 1.53, -0.69)
  stack(seam, 0, 1.52, 0, 0.71, 0.87, 0.71)
  stack(brick, 0, 2.39, 0, 0.59, 0.7, 0.59)
  stack(fire, 0, 3.09, 0, 0.53, 0.69, 0.53)
  for (let level = 0; level < 6; level++) {
    const y = 2.46 + level * 0.2
    const size = level < 3 ? 0.595 : 0.54
    stack(level === 3 ? ivory : 0xb84b32, 0, y, 0, size, level === 3 ? 0.096 : 0.033, size)
    stack(0xff985e, level % 2 ? 0.105 : -0.11, y + 0.087, size / 2, 0.176, 0.071, 0.025)
  }
  stack(ivory, 0, 3.695, 0, 0.61, 0.112, 0.61)
  stack(seam, 0, 3.807, 0, 0.7, 0.09, 0.7)
  stack(ink, 0, 3.897, 0, 0.47, 0.02, 0.47)
  for (const sign of [-1, 1]) {
    stack(fire, 0, 3.897, sign * 0.274, 0.67, 0.114, 0.122)
    stack(fire, sign * 0.274, 3.897, 0, 0.122, 0.114, 0.426)
  }
  // A low skylight on the west roof.
  b(steel, -1.32, 2.36, -0.45, 0.58, 0.49, 0.64)
  b(slate, -1.32, 2.85, -0.45, 0.7, 0.115, 0.78)
  b(glass, -1.32, 2.655, -0.125, 0.44, 0.144, 0.035)
  bush(b, -2.17, 1.22, 0.61, gold)
  bush(b, 2.22, 1.12, 0.56, ivory)
  bush(b, -0.33, 1.29, 0.46, 0xff9e62)
}

function station(b: Block) {
  const teal = 0x097981,
    jade = 0x18afab,
    blue = 0x135a80,
    deep = 0x13455b
  const tiles = [0x127d99, 0x199bad, 0x21b4bb, 0x199bad]
  b(steel, 0, 0, 0, 4.19, 0.185, 2.17)
  b(ivory, 0, 0.185, 0, 4.065, 1.365, 2.075)
  b(sand, 0, 1.48, 0, 4.16, 0.116, 2.15)
  b(deep, 0, 1.596, 0, 4.48, 0.112, 2.5)
  for (let i = 0; i < 5; i++) {
    const width = 4.39 - i * 0.235,
      depth = 2.39 - i * 0.385,
      y = 1.708 + i * 0.127
    b(tiles[i % 4], 0, y, 0, width, 0.127, depth)
    for (const s of [-1, 1]) {
      b(blue, s * (width * 0.5 - 0.053), y, 0, 0.11, 0.148, depth + 0.05)
      b(0x69d3ce, s * (width * 0.5 - 0.056), y + 0.06, depth * 0.5, 0.12, 0.077, 0.074)
    }
  }
  b(deep, 0, 2.343, 0, 3.53, 0.097, 0.29)
  b(jade, 0, 2.44, 0, 3.58, 0.054, 0.235)
  for (const s of [-1, 1]) {
    const front = side(b, 1.375 * s, 1.0375)
    sash(front, 0, 0.42, 0.79, 0.87, true)
    for (const u of [-1, 1]) front(teal, u * 0.445, 0.49, 0.125, 0.068, 0.76, 0.108)
    front(0xc06141, 0, 0.27, 0.207, 0.86, 0.175, 0.31)
    front(0x529c46, 0, 0.445, 0.226, 0.81, 0.095, 0.32)
    for (let i = -2; i <= 2; i++) front(i % 2 ? tomato : gold, i * 0.149, 0.535, 0.264, 0.12, 0.092, 0.144)
    const flank = side(b, 2.033 * s, 0, (s * Math.PI) / 2)
    for (const u of [-1, 1]) sash(flank, u * 0.47, 0.413, 0.69, 0.885, true)
    sash(side(b, 1.37 * s, -1.0375, Math.PI), 0, 0.42, 0.78, 0.87, true)
    for (const d of [-1, 1]) {
      b(chalk, s * 1.956, 0.19, d * 0.981, 0.19, 1.3, 0.19)
      b(sand, s * 1.956, 0.19, d * 0.981, 0.245, 0.15, 0.245)
    }
  }
  // Central ticket hall rises through the two lower tiled wings.
  b(sand, 0, 0, 0.366, 1.53, 0.245, 1.76)
  b(chalk, 0, 0.245, 0.366, 1.445, 2.772, 1.76)
  for (const s of [-1, 1]) {
    b(sand, s * 0.647, 0.245, 1.248, 0.147, 2.75, 0.135)
    b(ivory, s * 0.647, 0.245, 1.29, 0.101, 2.75, 0.081)
    b(teal, s * 0.647, 0.245, 1.291, 0.16, 0.143, 0.145)
    b(blue, s * 0.647, 1.65, 1.274, 0.163, 0.14, 0.151)
    b(ivory, s * 0.721, 2.34, 0.376, 0.049, 0.36, 0.46)
    b(teal, s * 0.75, 2.39, 0.376, 0.045, 0.26, 0.34)
  }
  const entrance = side(b, 0, 1.246)
  entrance(deep, 0, 0.24, 0.01, 0.899, 1.185, 0.119)
  for (const s of [-1, 1]) {
    entrance(teal, s * 0.201, 0.25, 0.08, 0.368, 1.11, 0.085)
    entrance(0x81dcdf, s * 0.201, 0.65, 0.13, 0.27, 0.622, 0.03)
    entrance(blue, s * 0.201, 0.89, 0.148, 0.29, 0.05, 0.026)
    entrance(gold, s * 0.068, 0.54, 0.139, 0.047, 0.128, 0.048)
    entrance(ink, s * 0.555, 1.02, 0.139, 0.136, 0.303, 0.133)
    entrance(sun, s * 0.555, 1.073, 0.177, 0.139, 0.19, 0.129)
    entrance(gold, s * 0.555, 1.32, 0.147, 0.157, 0.046, 0.152)
  }
  entrance(sand, 0, 0, 0.189, 1.46, 0.12, 0.365)
  entrance(ivory, 0, 0.12, 0.147, 1.266, 0.127, 0.29)
  entrance(deep, 0, 1.415, 0.124, 1.65, 0.114, 0.489)
  entrance(jade, 0, 1.529, 0.096, 1.545, 0.093, 0.404)
  entrance(blue, 0, 1.622, 0.045, 1.412, 0.077, 0.31)
  entrance(gold, 0, 1.419, 0.377, 1.69, 0.05, 0.045)
  entrance(teal, 0, 1.799, -0.057, 1.579, 0.105, 0.351)
  // A stepped bezel with a readable cream face. The hands point to about 10:10.
  const clock = side(b, 0, 1.287),
    cy = 2.48
  function dial(c: number, r: number, z: number) {
    clock(c, 0, cy - r, z, 1.015 * r, 2 * r, 0.074)
    for (const s of [-1, 1]) {
      clock(c, s * r * 0.666, cy - r * 0.826, z, r * 0.317, r * 1.652, 0.074)
      clock(c, s * r * 0.912, cy - r * 0.499, z, r * 0.175, r * 0.998, 0.074)
    }
  }
  dial(deep, 0.569, 0.035)
  dial(gold, 0.517, 0.112)
  dial(ivory, 0.461, 0.19)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      major = i % 3 === 0,
      h = major ? 0.089 : 0.048
    clock(
      major ? deep : 0xb28755,
      Math.sin(a) * 0.386,
      cy + Math.cos(a) * 0.386 - h / 2,
      0.247,
      major ? 0.045 : 0.031,
      h,
      0.035,
      -a,
    )
  }
  for (const [angle, len] of [
    [-Math.PI / 3, 0.313],
    [Math.PI / 3 - 0.08, 0.241],
  ]) {
    clock(ink, (-Math.sin(angle) * len) / 2, cy + ((Math.cos(angle) - 1) * len) / 2, 0.282, 0.055, len, 0.046, angle)
  }
  clock(tomato, 0, cy - 0.05, 0.316, 0.101, 0.101, 0.044)
  b(sand, 0, 3.017, 0.366, 1.535, 0.11, 1.855)
  b(deep, 0, 3.127, 0.366, 1.91, 0.111, 2.128)
  for (let i = 0; i < 5; i++) {
    const w = 1.82 - i * 0.319,
      d = 2.007 - i * 0.343
    b(tiles[(i + 1) % 4], 0, 3.238 + i * 0.135, 0.366, w, 0.135, d)
    for (const s of [-1, 1]) {
      b(blue, s * (w / 2 - 0.07), 3.238 + i * 0.135, 0.366, 0.14, 0.151, d + 0.036)
      b(0x74d7c6, s * (w / 2 - 0.07), 3.3 + i * 0.135, 0.366 + d * 0.5, 0.141, 0.079, 0.045)
    }
  }
  b(deep, 0, 3.913, 0.366, 0.435, 0.094, 0.49)
  b(gold, 0, 4.007, 0.366, 0.174, 0.174, 0.174)
  b(sun, 0, 4.181, 0.366, 0.096, 0.069, 0.096)
  bush(b, -1.92, 1.145, 0.65, gold)
  bush(b, 1.92, 1.145, 0.65, tomato)
}

/** Grounded at y=0. Entry faces +Z. The entire landmark uses one instanced draw. */
export function makeLandmark(index: number): THREE.Group {
  const shapes = [lighthouse, factory, station]
  if (!shapes[index]) throw new RangeError('Landmark index must be 0, 1, or 2')
  const blocks: [number, THREE.Matrix4][] = []
  const p = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3()
  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const add: Block = (color, x, y, z, w, h, d, roll = 0, yaw = 0) => {
    p.set(x, y + h / 2, z)
    q.setFromEuler(euler.set(0, yaw, roll, 'YXZ'))
    blocks.push([color, new THREE.Matrix4().compose(p, q, s.set(w, h, d))])
  }
  shapes[index](add)
  const group = new THREE.Group()
  group.name = ['海河灯塔', '棉三红砖工厂', '小钟楼车站'][index]
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }),
    blocks.length,
  )
  const tint = new THREE.Color()
  blocks.forEach(([color, matrix], i) => {
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, tint.setHex(color))
  })
  mesh.name = group.name
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.computeBoundingBox()
  mesh.computeBoundingSphere()
  // Keep the footprint centred even where the stairs or planter extends farther.
  const centre = mesh.boundingBox!.getCenter(new THREE.Vector3())
  mesh.position.set(-centre.x, 0, -centre.z)
  group.add(mesh)
  return group
}
