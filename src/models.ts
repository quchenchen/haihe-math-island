import * as THREE from 'three'

// Each model owns its geometry and material. Only the CPU-side cube template
// is shared; coloring faces here keeps a whole boat or crowd in one draw.
const cube = new THREE.BoxGeometry()
const unitPosition = cube.getAttribute('position')
const unitNormal = cube.getAttribute('normal')
const triangles = cube.getIndex()!
const paint = new THREE.Color()

class Blocks {
  positions: number[] = []
  normals: number[] = []
  colors: number[] = []
  indices: number[] = []

  box(x: number, y: number, z: number, width: number, height: number, depth: number, color: number, angle = 0) {
    const offset = this.positions.length / 3
    const c = Math.cos(angle),
      s = Math.sin(angle)
    paint.setHex(color)
    for (let v = 0; v < unitPosition.count; v++) {
      const px = unitPosition.getX(v) * width,
        py = unitPosition.getY(v) * height
      const nx = unitNormal.getX(v),
        ny = unitNormal.getY(v)
      this.positions.push(x + px * c - py * s, y + px * s + py * c, z + unitPosition.getZ(v) * depth)
      this.normals.push(nx * c - ny * s, nx * s + ny * c, unitNormal.getZ(v))
      this.colors.push(paint.r, paint.g, paint.b)
    }
    for (let i = 0; i < triangles.count; i++) this.indices.push(offset + triangles.getX(i))
  }

  mesh(name: string) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeBoundingSphere()
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true }))
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

// Shirts, hair, skin, accessories. The same index identifies a traveler on
// the pier and on the open deck. All feet stand at the group's local y = 0.
const outfits = [
  [0xf45844, 0x422c27, 0xffc18e, 0xffd353],
  [0x149994, 0x2c2530, 0xed9c67, 0xff8a42],
  [0xf4b526, 0x623b2c, 0xffceaa, 0x186687],
  [0x4e8fee, 0x2f2324, 0xb76c48, 0xffdc63],
  [0xec658d, 0x3d2731, 0xf7b483, 0xffbf4a],
  [0x45ad79, 0x594030, 0xfdd0a0, 0xf05b36],
  [0x705ad5, 0x252032, 0xd38a63, 0x90ebd0],
  [0xf1842a, 0x773f25, 0xffc285, 0x446ccd],
  [0x15a8cc, 0x31212b, 0xe1996a, 0xfbdf67],
  [0xd94256, 0x412b25, 0xffc995, 0x7ce2cf],
  [0x7fb536, 0x36232a, 0xb97553, 0xffdd82],
  [0x8560cf, 0x4d2e26, 0xffbd91, 0xff8558],
] as const

function passenger(parts: Blocks, index: number, x: number, y: number, z: number, scale: number) {
  const id = Math.abs(Math.trunc(index) || 0) % outfits.length
  const [shirt, hair, skin, accent] = outfits[id]
  const pants = [0x274d72, 0x35416a, 0x2a6772, 0x633f47][id % 4]
  const style = id % 6
  const b = (cx: number, cy: number, cz: number, w: number, h: number, d: number, color: number) =>
    parts.box(x + cx * scale, y + cy * scale, z + cz * scale, w * scale, h * scale, d * scale, color)

  for (const side of [-1, 1]) {
    b(side * 0.069, 0.119, 0, 0.108, 0.167, 0.135, pants)
    b(side * 0.069, 0.038, 0.021, 0.119, 0.069, 0.177, 0x293649)
    b(side * 0.069, 0.011, 0.021, 0.12, 0.022, 0.178, 0xffefd4)
    b(side * 0.153, 0.348, 0, 0.079, 0.151, 0.144, shirt)
    b(side * 0.155, 0.252, 0.016, 0.069, 0.081, 0.112, skin)
  }
  b(0, 0.312, 0, 0.244, 0.254, 0.159, shirt)
  b(0, 0.432, 0, 0.136, 0.072, 0.118, skin)
  b(0, 0.397, 0.082, 0.1, 0.04, 0.012, 0xfff3d7)
  if (id % 3 === 0) {
    b(0, 0.31, 0.082, 0.246, 0.045, 0.012, accent)
  } else if (id % 3 === 1) {
    b(0, 0.249, 0.084, 0.152, 0.069, 0.015, accent)
    b(0, 0.287, 0.093, 0.169, 0.018, 0.018, 0xfff6d8)
  } else {
    b(-0.07, 0.332, 0.083, 0.052, 0.06, 0.012, accent)
    b(0.07, 0.384, 0.083, 0.032, 0.114, 0.012, pants)
  }

  // Wide, square faces and a small interrupted fringe make the eyes
  // readable from the harbor camera, even in the back row.
  b(0, 0.602, 0, 0.309, 0.27, 0.269, skin)
  b(0, 0.687, -0.116, 0.333, 0.206, 0.09, hair)
  b(0, 0.763, -0.005, 0.344, 0.088, 0.31, hair)
  b(-0.104, 0.706, 0.132, 0.137, 0.067, 0.046, hair)
  b(0.127, 0.713, 0.131, 0.09, 0.053, 0.047, hair)
  for (const side of [-1, 1]) {
    b(side * 0.157, 0.601, 0, 0.031, 0.065, 0.082, skin)
    b(side * 0.156, 0.689, 0.046, 0.035, 0.082, 0.121, hair)
    b(side * 0.071, 0.6, 0.137, 0.04, 0.05, 0.014, 0x30232c)
    b(side * 0.071 - 0.006, 0.614, 0.145, 0.013, 0.014, 0.004, 0xfffaf0)
    b(side * 0.107, 0.552, 0.136, 0.047, 0.022, 0.009, 0xf38a72)
  }
  b(0, 0.535, 0.137, 0.049, 0.016, 0.012, 0x923f38)

  if (style === 0 || style === 3) {
    b(0, 0.795, -0.005, 0.358, 0.067, 0.313, accent)
    b(0, 0.834, -0.022, 0.261, 0.035, 0.232, accent)
    b(0, 0.76, 0.145, 0.258, 0.031, 0.122, shirt)
    b(0, 0.798, 0.155, 0.069, 0.045, 0.012, 0xfff6dc)
  } else if (style === 1 || style === 4) {
    for (const side of [-1, 1]) {
      b(side * 0.16, 0.706, -0.084, 0.091, 0.106, 0.127, hair)
      b(side * 0.164, 0.775, -0.079, 0.064, 0.048, 0.102, accent)
    }
    b(0.099, 0.775, 0.145, 0.084, 0.055, 0.031, accent)
    b(0.099, 0.809, 0.145, 0.038, 0.037, 0.03, accent)
    b(0, 0.825, -0.052, 0.123, 0.052, 0.126, hair)
  } else if (style === 2) {
    b(-0.023, 0.814, -0.023, 0.251, 0.049, 0.251, hair)
    b(-0.038, 0.703, 0.147, 0.058, 0.091, 0.033, hair)
    b(0.081, 0.835, -0.051, 0.076, 0.031, 0.104, hair)
  } else {
    b(0, 0.787, -0.077, 0.351, 0.094, 0.214, hair)
    b(0, 0.79, 0.07, 0.353, 0.055, 0.073, accent)
    b(0.09, 0.824, -0.05, 0.118, 0.052, 0.144, hair)
    for (const side of [-1, 1]) b(side * 0.147, 0.567, -0.088, 0.069, 0.18, 0.126, hair)
  }
}

export function makePassenger(index: number): THREE.Group {
  const person = new THREE.Group()
  person.name = 'passenger'
  const parts = new Blocks()
  passenger(parts, index, 0, 0, 0, 1)
  person.add(parts.mesh('traveler'))
  return person
}

const cream = 0xfff8df,
  white = 0xfffdf1,
  golden = 0xffbb25,
  pumpkin = 0xef821c
const navy = 0x144671,
  sea = 0x147da7,
  red = 0xe34630,
  pane = 0x1c607a
const sky = 0x69cfde,
  wood = 0xe8a05a,
  sand = 0xffcd81
const stepHeight = 0.183

function ferryBody() {
  const parts = new Blocks()
  const box = parts.box.bind(parts)

  // Long straight passenger deck, clipped stern and stepped bow towards +X.
  const stations = [
    [-2.25, -2.07, 0.737],
    [-2.07, -1.89, 0.86],
    [-1.89, 1.42, 0.94],
    [1.42, 1.68, 0.866],
    [1.68, 1.9, 0.728],
    [1.9, 2.1, 0.536],
    [2.1, 2.25, 0.305],
  ]
  for (const [from, to, beam] of stations) {
    const section = (bottom: number, top: number, inset: number, paint: number) =>
      box((from + to) * 0.5, (bottom + top) * 0.5, 0, to - from, top - bottom, 2 * (beam - inset), paint)
    section(-0.14, 0.088, 0.077, navy)
    section(0.088, 0.215, 0.028, sea)
    section(0.215, 0.565, 0, cream)
    section(0.565, 0.66, -0.031, pumpkin)
    section(0.66, 0.745, -0.041, golden)
    section(0.745, 0.775, 0.019, sand)
  }
  for (const side of [-1, 1]) {
    for (const x of [-1.64, -1.355, -0.517, -0.232, 0.053, 0.34, 1.18]) {
      box(x, 0.39, side * 0.947, 0.187, 0.158, 0.025, navy)
      box(x, 0.397, side * 0.961, 0.129, 0.094, 0.015, sea)
      box(x - 0.026, 0.414, side * 0.971, 0.055, 0.039, 0.008, sky)
    }
    // The four rescue rings sit off the hull so that the blue waterline
    // and the wood deck remain visible through their centers.
    for (const x of [-0.952, 0.754]) {
      for (let k = 0; k < 8; k++) {
        const angle = (k * Math.PI) / 4
        box(
          x - 0.186 * Math.sin(angle),
          0.468 + 0.186 * Math.cos(angle),
          side * 1.001,
          0.177,
          0.091,
          k % 2 ? 0.09 : 0.096,
          k % 2 ? white : red,
          angle,
        )
      }
    }
    const rail = side > 0 ? 0 : 2 * stepHeight
    for (const x of [-1.78, -1.1, -0.42, 0.22]) {
      box(x, 0.867 + rail * 0.5, side * 0.882, 0.054, 0.19 + rail, 0.051, cream)
    }
    box(-0.778, 0.966 + rail, side * 0.882, 2.069, 0.052, 0.056, navy)
    box(-1.968, 0.844, side * 0.704, 0.086, 0.143, 0.084, navy)
    box(-1.968, 0.923, side * 0.704, 0.144, 0.044, 0.127, sea)
  }
  box(-2.113, 0.924, 0, 0.053, 0.05, 1.35, navy)
  for (const z of [-0.65, 0, 0.65]) box(-2.113, 0.85, z, 0.045, 0.157, 0.046, white)

  // The rear two benches are stepped so passengers can see over one another.
  for (let row = 0; row < 3; row++) {
    const z = 0.581 - row * 0.581
    const rise = stepHeight * row
    box(-0.878, 0.786 + rise * 0.5, z, 2.164, 0.022 + rise, 0.562, row === 1 ? wood : sand)
  }

  // Bridge with a wraparound windshield and a projecting two-tone sun visor.
  box(0.975, 0.852, 0, 1.47, 0.16, 1.552, cream)
  box(0.952, 1.055, 0, 1.382, 0.27, 1.432, white)
  box(0.952, 1.171, 0, 1.43, 0.064, 1.502, sea)
  box(0.952, 1.421, 0, 1.363, 0.449, 1.401, pane)
  for (const side of [-1, 1]) {
    for (const x of [0.318, 0.976, 1.582]) box(x, 1.424, side * 0.692, 0.079, 0.471, 0.097, white)
    for (const x of [0.641, 1.282]) {
      box(x, 1.557, side * 0.706, 0.477, 0.065, 0.02, 0x358eaa)
      box(x - 0.126, 1.477, side * 0.72, 0.14, 0.056, 0.019, sky)
      box(x - 0.186, 1.416, side * 0.72, 0.056, 0.08, 0.019, sky)
    }
    box(0.464, 1.039, side * 0.726, 0.243, 0.072, 0.029, golden)
    for (const x of [1.16, 1.272, 1.384]) box(x, 1.045, side * 0.722, 0.051, 0.11, 0.026, navy)
  }
  for (const z of [-0.64, -0.217, 0.217, 0.64]) box(1.627, 1.417, z, 0.058, 0.458, 0.048, cream)
  for (const z of [-0.428, 0, 0.428]) box(1.637, 1.548, z, 0.021, 0.071, 0.314, sky)
  box(0.264, 1.227, 0, 0.041, 0.84, 0.493, sea)
  box(0.235, 1.341, 0, 0.021, 0.368, 0.346, pane)
  box(0.216, 1.082, -0.149, 0.031, 0.043, 0.085, golden)
  box(0.966, 1.659, 0, 1.577, 0.107, 1.623, cream)
  box(0.964, 1.739, 0, 1.691, 0.094, 1.732, pumpkin)
  box(0.963, 1.823, 0, 1.58, 0.104, 1.63, golden)
  box(0.96, 1.883, 0, 1.323, 0.029, 1.381, 0xffd250)
  // Bow bitt, small bow rail and a pair of navigation lights.
  box(2.025, 0.846, 0, 0.108, 0.145, 0.107, navy)
  box(2.025, 0.925, 0, 0.163, 0.039, 0.146, sea)
  for (const side of [-1, 1]) {
    box(1.991, 0.9, side * 0.507, 0.046, 0.272, 0.048, cream)
    box(1.842, 1.039, side * 0.507, 0.351, 0.048, 0.048, navy)
    box(1.485, 1.942, side * 0.611, 0.139, 0.143, 0.128, side > 0 ? 0x17b990 : red)
    box(1.485, 2.014, side * 0.611, 0.149, 0.033, 0.132, white)
  }
  box(1.994, 1.039, 0, 0.048, 0.048, 1.012, navy)
  // A striped little funnel and a pennant streaming towards the stern.
  box(0.553, 1.928, -0.087, 0.46, 0.094, 0.51, navy)
  box(0.553, 2.069, -0.087, 0.36, 0.21, 0.424, red)
  box(0.553, 2.178, -0.087, 0.362, 0.077, 0.427, white)
  box(0.553, 2.249, -0.087, 0.357, 0.074, 0.424, red)
  box(0.553, 2.298, -0.087, 0.431, 0.055, 0.482, navy)
  box(0.553, 2.325, -0.087, 0.306, 0.011, 0.345, 0x22344b)
  box(1.233, 2.257, 0.031, 0.043, 0.727, 0.044, navy)
  box(1.233, 2.65, 0.031, 0.086, 0.084, 0.085, golden)
  box(1.112, 2.487, 0.031, 0.212, 0.219, 0.045, red)
  box(0.909, 2.468, 0.011, 0.202, 0.213, 0.046, 0xf04e30)
  box(0.729, 2.495, -0.01, 0.165, 0.199, 0.047, red)
  box(1.107, 2.489, 0.031, 0.085, 0.088, 0.051, 0xffe064)
  return parts.mesh('ferry-hull')
}

const passengerMeshName = 'ferry-passengers'
const rowSize = 4
const capacity = 12

/** The origin is the waterline. The bow points along local +X. */
export function makeFerry(): THREE.Group {
  const boat = new THREE.Group()
  boat.name = 'ferry'
  const passengers = new Blocks()
  const ends = [0]
  for (let i = 0; i < capacity; i++) {
    const row = Math.floor(i / rowSize)
    const seat = i % rowSize
    passenger(passengers, i, -1.657 + seat * 0.519, 0.801 + row * stepHeight, 0.581 - row * 0.581, 0.94)
    ends.push(passengers.indices.length)
  }
  const crowd = passengers.mesh(passengerMeshName)
  crowd.userData.ends = ends
  boat.add(ferryBody(), crowd)
  fillFerry(boat, 0)
  return boat
}

/** Change the visible prefix without reallocating meshes or GPU buffers. */
export function fillFerry(boat: THREE.Group, count: number): void {
  const crowd = boat.getObjectByName(passengerMeshName)
  if (!(crowd instanceof THREE.Mesh)) return
  const size = Math.min(capacity, Math.max(0, Math.trunc(count) || 0))
  crowd.geometry.setDrawRange(0, crowd.userData.ends[size])
  crowd.visible = size > 0
}
