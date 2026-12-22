import { DynamicDrawUsage, Group, Matrix4, Sphere, Vector3, type Scene } from 'three'
import { Bricks } from '../islands'

const ink = 0x203154,
  cherry = 0xee5050,
  pink = 0xff8ea6,
  white = 0xfffdf0,
  cream = 0xffefcb
const gold = 0xffb334,
  lemon = 0xffec68,
  cobalt = 0x406dd9,
  cyan = 0x58dbff,
  mint = 0x4be6b4,
  sea = 0x117e93,
  blueIce = 0xc6f6ff,
  honeyRed = 0xe85432
const signs = [-1, 1]
const spectrum = [0xff6574, 0xffa134, 0xffef65, 0x5be278, 0x37d7f3, 0x6786fa, 0xba7aff]
type Add = Bricks['add']
type Joint = (x: number, y: number, z: number, move: (node: Group, time: number) => void) => Add

function smile(b: Add, joint: Joint, y: number, z: number, spacing: number) {
  const eyes = joint(0, y, z, (node, t) => {
    const phase = t % 5.3
    node.scale.y = Math.min(1, 0.13 + Math.min(Math.abs(phase - 1.7), Math.abs(phase - 4.35)) * 14)
  })
  for (const s of signs) {
    eyes(s * spacing, -0.045, 0, 0.062, 0.089, 0.035, ink)
    eyes(s * spacing - 0.01, 0.006, 0.021, 0.023, 0.026, 0.01, white)
    b(s * (spacing + 0.045), y - 0.083, z, 0.069, 0.029, 0.02, pink)
    b(s * 0.032, y - 0.056, z, 0.019, 0.016, 0.024, ink)
  }
  b(0, y - 0.069, z, 0.052, 0.016, 0.026, ink)
}

function plane(b: Add, joint: Joint) {
  // The halves have opposite folds. Each course narrows toward the paper nose.
  for (let i = 0; i < 10; i++) {
    const z = 0.445 - i * 0.097
    b(0, -0.02 - i * 0.013, z, 0.052, 0.048 + i * 0.013, 0.099, i < 3 ? cherry : 0x75b3d7)
    for (const s of signs) {
      const w = 0.029 + i * 0.048
      b(s * (0.024 + w * 0.5), 0.002, z, w, 0.039, 0.097, s > 0 ? white : 0xc2e9ff)
      b(s * (w + 0.027), 0.025, z, 0.045, 0.065, 0.098, i < 4 ? cherry : i === 7 ? gold : cobalt)
      if (i > 2) b(s * (w * 0.53), 0.043, z, 0.032, 0.011, 0.095, 0x70cbe7)
    }
  }
  b(0, 0.022, 0.475, 0.087, 0.05, 0.08, cherry)
  for (const s of signs) {
    b(0.285 * s, 0.046, -0.373, 0.128, 0.015, 0.051, cherry)
    b(0.285 * s, 0.046, -0.373, 0.05, 0.017, 0.127, cherry)
    const ribbon = joint(0.24 * s, 0.028, -0.47, (node, t) => {
      node.rotation.x = 0.29 * Math.sin(8 * t + s)
    })
    ribbon(0, 0, -0.06, 0.05, 0.021, 0.128, s > 0 ? cherry : cyan)
    ribbon(s * 0.02, 0.014, -0.16, 0.05, 0.02, 0.11, s > 0 ? pink : blueIce)
  }
}

function star(b: Add, x: number, y: number, z: number, size: number) {
  b(x, y - size * 0.48, z, size * 0.28, size, 0.06, lemon)
  b(x, y - size * 0.16, z, size, size * 0.34, 0.063, lemon)
  b(x, y - size * 0.27, z, size * 0.61, size * 0.57, 0.067, gold)
  b(x, y - size * 0.16, z + 0.03, size * 0.33, size * 0.29, 0.031, white)
}

function jelly(b: Add, joint: Joint) {
  b(0, -0.065, 0, 0.72, 0.235, 0.55, 0x9887f4)
  b(0, 0.17, 0, 0.62, 0.12, 0.48, 0xd493ff)
  b(0, 0.29, 0, 0.41, 0.097, 0.36, 0xffbdf6)
  for (const s of signs) {
    b(s * 0.374, -0.072, 0, 0.085, 0.153, 0.39, 0x7d73e2)
    b(s * 0.252, 0.203, 0.243, 0.066, 0.039, 0.037, white)
  }
  for (let i = -2; i <= 2; i++) {
    b(i * 0.15, -0.139, 0, 0.133, 0.09, 0.54, i % 2 ? 0x7a63dc : 0xb089fa)
    const strand = joint(0.135 * i, -0.13, i % 2 ? 0.077 : -0.047, (node, t) => {
      node.rotation.z = 0.32 * Math.sin(4.1 * t - 0.89 * i)
      node.scale.y = 0.91 + 0.13 * Math.cos(3.3 * t + 0.82 * i)
    })
    const h = i % 2 ? 0.296 : 0.366
    strand(0, -h, 0, 0.052, h, 0.063, 0x79ccea)
    strand(0, -h - 0.04, 0, 0.091, 0.084, 0.092, i % 2 ? pink : cyan)
  }
  star(b, 0, 0.323, 0.214, 0.286)
  smile(b, joint, 0.075, 0.283, 0.152)
}

function rocket(b: Add, joint: Joint) {
  b(0, -0.21, 0, 0.455, 0.456, 0.356, white)
  b(0, -0.28, 0, 0.424, 0.087, 0.364, cherry)
  b(0, -0.326, 0, 0.305, 0.065, 0.29, ink)
  for (let i = 0; i < 4; i++) {
    const w = 0.43 - 0.1 * i
    b(0, 0.245 + i * 0.068, 0, w, 0.069, w * 0.85, i < 2 ? cherry : 0xff764b)
  }
  b(0, 0.518, 0, 0.083, 0.08, 0.083, lemon)
  for (const s of signs) {
    for (let i = 0; i < 3; i++)
      b(s * (0.255 + 0.052 * i), -0.314, 0, 0.065, 0.361 - 0.086 * i, 0.146, i < 2 ? cherry : 0xb22d4c)
    b(s * 0.264, -0.141, 0.09, 0.056, 0.076, 0.04, gold)
  }
  b(0, -0.128, 0.185, 0.386, 0.319, 0.064, sea)
  b(0, -0.099, 0.218, 0.336, 0.265, 0.042, cyan)
  b(0, 0.121, 0.245, 0.201, 0.025, 0.018, blueIce)
  smile(b, joint, 0.038, 0.251, 0.08)
  const jet = joint(0, -0.317, 0, (node, t) => {
    node.scale.y = 0.81 + 0.18 * Math.sin(18 * t) + 0.085 * Math.cos(25 * t)
  })
  jet(0, -0.12, 0, 0.211, 0.117, 0.212, gold)
  jet(0, -0.201, 0, 0.127, 0.145, 0.135, lemon)
  jet(0, -0.276, 0, 0.051, 0.096, 0.055, white)
}

function whale(b: Add, joint: Joint) {
  b(0, -0.096, 0.068, 0.613, 0.287, 0.65, 0x5698f1)
  b(0, 0.191, 0.062, 0.491, 0.098, 0.546, 0x78bff9)
  b(0, -0.194, 0.088, 0.561, 0.123, 0.621, white)
  b(0, -0.235, 0.083, 0.43, 0.073, 0.48, blueIce)
  b(0, -0.073, -0.297, 0.375, 0.193, 0.21, cobalt)
  for (const s of signs) {
    b(0.296 * s, 0.065, 0.223, 0.06, 0.053, 0.076, blueIce)
    const fin = joint(s * 0.271, -0.092, 0.08, (node, t) => {
      node.rotation.z = s * (0.35 * Math.sin(t * 4) - 0.34)
    })
    fin(s * 0.084, -0.01, 0, 0.2, 0.082, 0.193, cobalt)
    fin(s * 0.168, -0.005, -0.07, 0.125, 0.068, 0.119, cyan)
  }
  const tail = joint(0, 0, -0.352, (node, t) => {
    node.rotation.x = 0.43 + 0.36 * Math.sin(t * 3.18)
  })
  tail(0, -0.03, -0.07, 0.186, 0.12, 0.207, cobalt)
  for (const s of signs) {
    tail(s * 0.104, 0.044, -0.189, 0.205, 0.076, 0.13, 0x5aa4ff, s * 0.31)
    tail(s * 0.226, 0.078, -0.235, 0.101, 0.079, 0.101, cyan)
  }
  const puff = joint(0, 0.29, 0.023, (node, t) => {
    node.scale.y = 0.83 + 0.18 * Math.sin(t * 4.2)
    node.rotation.z = 0.08 * Math.cos(t * 3)
  })
  puff(0, 0, 0, 0.061, 0.167, 0.061, cyan)
  for (const s of signs) {
    puff(s * 0.052, 0.13, 0, 0.096, 0.07, 0.071, blueIce)
    puff(s * 0.117, 0.153, 0, 0.071, 0.075, 0.065, white)
    puff(s * 0.154, 0.086, 0, 0.061, 0.062, 0.055, cyan)
  }
  smile(b, joint, 0.061, 0.403, 0.129)
}

function dragon(b: Add, joint: Joint) {
  b(0, -0.144, -0.098, 0.39, 0.394, 0.53, 0x24b795)
  b(0, -0.075, 0.207, 0.506, 0.373, 0.37, mint)
  b(0, 0.298, 0.2, 0.37, 0.06, 0.287, 0x89f9b8)
  b(0, -0.17, 0.35, 0.37, 0.123, 0.232, cream)
  for (const s of signs) {
    b(s * 0.072, -0.08, 0.461, 0.043, 0.025, 0.026, sea)
    b(s * 0.172, 0.31, 0.159, 0.083, 0.119, 0.094, gold)
    b(s * 0.174, 0.406, 0.123, 0.065, 0.08, 0.069, lemon)
    b(s * 0.258, 0.187, 0.126, 0.102, 0.122, 0.149, 0x1da791)
    b(s * 0.139, -0.251, 0.047, 0.135, 0.175, 0.18, 0x1b917f)
    b(s * 0.15, -0.255, 0.133, 0.12, 0.069, 0.063, cream)
    const wing = joint(s * 0.174, 0.086, -0.1, (node, t) => {
      node.rotation.z = s * (0.29 + 0.53 * Math.cos(6 * t))
    })
    for (let j = 0; j < spectrum.length; j++) {
      const w = 0.325 - 0.03 * j
      wing(s * w * 0.5, 0.103 - 0.032 * j, -0.043 * j, w, 0.054, 0.079, spectrum[j])
    }
    wing(s * 0.347, 0.148, 0.006, 0.052, 0.09, 0.073, lemon)
  }
  const tail = joint(0, -0.037, -0.267, (node, t) => {
    node.rotation.y = 0.46 * Math.sin(3.2 * t)
  })
  for (let i = 0; i < 5; i++)
    tail(0, -0.051 + i * 0.032, -0.055 * i, 0.16 - i * 0.021, 0.134 - i * 0.011, 0.091, spectrum[5 - i])
  star(tail, 0, 0.178, -0.285, 0.167)
  smile(b, joint, 0.103, 0.397, 0.122)
}

function popcorn(b: Add, joint: Joint) {
  b(0, -0.349, 0, 0.44, 0.093, 0.401, 0xb53649)
  b(0, -0.277, 0, 0.533, 0.342, 0.443, white)
  b(0, -0.295, 0, 0.49, 0.049, 0.468, cherry)
  for (let j = -2; j <= 2; j++) b(0.111 * j, -0.249, 0, 0.053, 0.314, 0.457, cherry)
  b(0, 0.051, 0, 0.602, 0.071, 0.493, honeyRed)
  b(0, 0.097, 0, 0.63, 0.232, 0.508, cream)
  b(0, 0.329, 0, 0.48, 0.133, 0.361, white)
  for (const s of signs) {
    b(s * 0.286, 0.231, 0.021, 0.168, 0.146, 0.306, 0xffda77)
    b(s * 0.18, 0.307, 0.103, 0.125, 0.113, 0.24, lemon)
    b(s * 0.127, -0.409, 0.012, 0.157, 0.09, 0.18, ink)
    const arm = joint(s * 0.241, -0.066, 0.01, (node, t) => {
      node.rotation.z = s * (0.06 + 0.61 * Math.sin(4.1 * t + s))
    })
    arm(s * 0.08, -0.025, 0, 0.161, 0.066, 0.082, pink)
    arm(s * 0.17, -0.04, 0, 0.091, 0.108, 0.09, white)
    const kernel = joint(s * 0.331, 0.37, -0.107, (node, t) => {
      const jump = (t * 0.74 + 1 + 0.25 * s) % 1
      node.position.y = 0.35 + 0.77 * jump * (1 - jump)
      node.rotation.z = s * t * 3
    })
    kernel(0, -0.045, 0, 0.121, 0.097, 0.102, lemon)
    kernel(-0.012, 0.014, 0, 0.089, 0.076, 0.077, white)
  }
  b(0, -0.225, 0.237, 0.213, 0.193, 0.022, honeyRed)
  star(b, 0, -0.12, 0.255, 0.152)
  smile(b, joint, 0.233, 0.259, 0.126)
}

const forms = [plane, jelly, rocket, whale, dragon, popcorn]

// A rig shares one instance batch. Only articulated blocks change matrices in flight.
function build(id: number) {
  const blocks = new Bricks()
  const parts: { node: Group; indices: number[]; move: (node: Group, time: number) => void }[] = []
  const joint: Joint = (x, y, z, move) => {
    const node = new Group()
    node.position.set(x, y, z)
    const indices: number[] = []
    parts.push({ node, indices, move })
    return (...args) => {
      indices.push(blocks.entries.length)
      blocks.add(...args)
    }
  }
  forms[id - 1](blocks.add.bind(blocks), joint)
  const mesh = blocks.bake()
  mesh.name = 'daily-buddy-' + id
  mesh.castShadow = false
  // The streamers, exhaust and wing tips extend past the main silhouette.
  if (id === 1 || id === 3 || id === 5) mesh.scale.setScalar(0.9)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.boundingSphere = new Sphere(new Vector3(), 1)
  const matrix = new Matrix4()
  function animate(t: number) {
    for (const { node, indices, move } of parts) {
      move(node, t)
      node.updateMatrix()
      for (const index of indices) {
        matrix.multiplyMatrices(node.matrix, blocks.entries[index][0])
        mesh.setMatrixAt(index, matrix)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, animate }
}

export function makeBuddy(scene: Scene) {
  const cache = new Map<number, ReturnType<typeof build>>()
  let current: ReturnType<typeof build> | undefined
  let active = 0
  const pose = { x: 0, y: 0, z: 0, yaw: 0, time: 0 }
  function equip(id: number) {
    if (!Number.isInteger(id) || id < 0 || id > forms.length) id = 0
    if (active === id) return
    if (current) scene.remove(current.mesh)
    active = id
    current = undefined
    if (!id) return
    current = cache.get(id)
    if (!current) {
      current = build(id)
      cache.set(id, current)
    }
    scene.add(current.mesh)
    follow(pose.x, pose.y, pose.z, pose.yaw, pose.time)
  }
  function follow(x: number, y: number, z: number, yaw: number, time: number) {
    pose.x = x
    pose.y = y
    pose.z = z
    pose.yaw = yaw
    pose.time = time
    if (!current) return
    const { mesh, animate } = current
    const sway = time * 1.58 + active
    const right = 1.18 + 0.12 * Math.cos(sway),
      back = 0.31 + 0.13 * Math.sin(sway * 0.81)
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const hover = active === 6 ? 0.19 * Math.abs(Math.sin(3.5 * time)) : 0.13 * Math.sin(sway * 1.49)
    mesh.position.set(x + c * right - s * back, y + 2.07 + hover, z + s * right + c * back)
    const heading = active === 1 ? -1.03 : active === 4 ? -0.71 : -0.31
    const pitch = active === 3 ? -0.14 : active === 1 ? 0.28 : -0.08
    mesh.rotation.set(
      pitch + 0.08 * Math.cos(sway),
      heading - yaw + 0.21 * Math.sin(sway * 0.8),
      0.11 * Math.sin(1.32 * sway),
      'YXZ',
    )
    animate(time)
  }
  return { equip, follow }
}
