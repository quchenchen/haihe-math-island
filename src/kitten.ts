import * as T from 'three'
import { Bricks } from './islands'

/** Ginger harbor kitten. +Z faces the player, y = 0 is paw level.
 * The caller owns the root transform and passes elapsed seconds to animate.
 */
export function makeKitten(): { root: T.Group; animate: (time: number, moving: boolean) => void } {
  const root = new T.Group()
  root.name = 'harbor-kitten'
  // Keep the rig in model space, separate from the follower's world transform.
  // Each cube gets its joint transform in the same instanced draw.
  const rig = new T.Group(),
    blocks = new Bricks()
  const joints: T.Group[] = []
  function joint(parent: T.Group, x: number, y: number, z: number) {
    const node = new T.Group()
    node.position.set(x, y, z)
    parent.add(node)
    return node
  }
  function part(node: T.Group) {
    return (x: number, y: number, z: number, w: number, h: number, d: number, color: number) => {
      blocks.add(x, y, z, w, h, d, color)
      joints.push(node)
    }
  }
  const ginger = 0xff9132,
    apricot = 0xffb44b,
    marmalade = 0xe96920,
    stripe = 0xc34d20
  const milk = 0xfffaea,
    cream = 0xffe6bf,
    nose = 0xeb7476,
    blush = 0xff9393,
    cocoa = 0x502d28
  const eye = 0x202035,
    teal = 0x008e94,
    mint = 0x25d2bb,
    marine = 0x066e83
  const torso = joint(rig, 0, 0.32, -0.063)
  const b = part(torso)
  b(0, -0.104, 0, 0.44, 0.286, 0.664, ginger)
  b(0, 0.126, -0.016, 0.402, 0.088, 0.582, apricot)
  b(0, -0.134, 0.039, 0.366, 0.123, 0.545, milk)
  b(0, -0.101, 0.295, 0.408, 0.23, 0.147, milk)
  b(0, -0.052, -0.315, 0.382, 0.197, 0.117, ginger)
  for (const s of [-1, 1]) {
    b(s * 0.208, -0.04, -0.152, 0.049, 0.155, 0.237, ginger)
    b(s * 0.217, -0.08, 0.125, 0.026, 0.074, 0.238, cream)
    b(s * 0.162, -0.073, -0.328, 0.063, 0.11, 0.095, milk)
  }
  for (const z of [-0.222, -0.041, 0.122]) {
    b(0, 0.19, z, 0.404, 0.029, 0.075, marmalade)
    for (const s of [-1, 1]) b(s * 0.205, 0.068, z, 0.05, 0.133, 0.074, marmalade)
  }

  // Seaglass neckerchief, side knot, two trailing ends and a slit brass bell.
  b(0, 0.024, 0.293, 0.511, 0.131, 0.214, marine)
  b(0, 0.055, 0.288, 0.519, 0.112, 0.223, teal)
  b(0, 0.094, 0.292, 0.524, 0.034, 0.226, mint)
  b(0, -0.032, 0.399, 0.304, 0.104, 0.071, teal)
  b(0, -0.065, 0.418, 0.183, 0.052, 0.052, marine)
  b(-0.251, 0.071, 0.213, 0.113, 0.113, 0.122, mint)
  b(-0.258, 0.077, 0.11, 0.093, 0.08, 0.194, teal)
  b(-0.252, 0.093, 0.022, 0.077, 0.056, 0.059, mint)
  b(-0.26, -0.005, 0.166, 0.075, 0.135, 0.077, marine)
  const bell = joint(torso, 0, 0.04, 0.453),
    brass = part(bell)
  brass(0, -0.044, 0, 0.048, 0.066, 0.047, 0xd78612)
  brass(0, -0.138, 0, 0.109, 0.108, 0.094, 0xffb328)
  brass(0, -0.113, 0.006, 0.134, 0.062, 0.098, 0xffd643)
  brass(-0.028, -0.077, 0.058, 0.035, 0.023, 0.009, 0xfff7bc)
  brass(0, -0.139, 0.053, 0.017, 0.045, 0.014, 0x754124)
  brass(0, -0.115, 0.057, 0.033, 0.03, 0.015, 0x754124)

  const head = joint(torso, 0, 0.368, 0.354),
    face = part(head)
  // Rounded stepped cheeks, a white blaze, and three dark tabby marks.
  face(0, -0.139, 0, 0.629, 0.334, 0.469, ginger)
  face(0, 0.148, -0.005, 0.559, 0.081, 0.425, apricot)
  face(0, -0.176, 0.033, 0.562, 0.151, 0.422, milk)
  face(0, -0.193, 0.108, 0.414, 0.084, 0.295, milk)
  face(0, -0.087, 0.239, 0.184, 0.136, 0.034, milk)
  face(0, 0.043, 0.239, 0.092, 0.083, 0.026, milk)
  face(0, 0.109, 0.221, 0.051, 0.049, 0.039, milk)
  for (const i of [-1, 0, 1]) {
    face(i * 0.108, 0.218, -0.041, 0.051, 0.017, i === 0 ? 0.325 : 0.251, marmalade)
    face(i * 0.108, 0.114, -0.222, 0.054, 0.096, 0.043, marmalade)
    if (i !== 0) face(i * 0.108, 0.122, 0.224, 0.052, 0.076, 0.03, marmalade)
  }
  for (const s of [-1, 1]) {
    face(s * 0.294, -0.104, 0.021, 0.093, 0.173, 0.357, ginger)
    face(s * 0.289, -0.131, 0.187, 0.088, 0.119, 0.108, milk)
    face(s * 0.333, 0.003, -0.003, 0.024, 0.037, 0.161, stripe)
    face(s * 0.316, 0.083, -0.063, 0.022, 0.037, 0.218, marmalade)
    face(s * 0.219, -0.075, 0.248, 0.075, 0.035, 0.018, blush)
    face(s * 0.08, -0.125, 0.256, 0.133, 0.095, 0.071, milk)
    face(s * 0.036, -0.099, 0.295, 0.055, 0.015, 0.013, cocoa)
    face(s * 0.062, -0.088, 0.294, 0.015, 0.019, 0.013, cocoa)
    face(s * 0.319, -0.084, 0.251, 0.137, 0.012, 0.017, cocoa)
    face(s * 0.312, -0.124, 0.254, 0.111, 0.011, 0.017, cocoa)
    // Each ear tapers independently of the head, with pink inset steps.
    face(s * 0.218, 0.169, -0.003, 0.186, 0.09, 0.192, ginger)
    face(s * 0.235, 0.251, -0.019, 0.148, 0.085, 0.163, ginger)
    face(s * 0.246, 0.332, -0.036, 0.094, 0.069, 0.123, apricot)
    face(s * 0.248, 0.396, -0.047, 0.052, 0.029, 0.08, marmalade)
    face(s * 0.222, 0.217, 0.095, 0.116, 0.067, 0.028, blush)
    face(s * 0.237, 0.278, 0.066, 0.072, 0.055, 0.021, nose)
    face(s * 0.244, 0.33, 0.031, 0.037, 0.036, 0.016, blush)
  }
  face(0, -0.091, 0.294, 0.013, 0.046, 0.016, cocoa)
  face(0, -0.059, 0.305, 0.049, 0.035, 0.018, nose)
  face(0, -0.046, 0.305, 0.079, 0.025, 0.019, nose)
  const eyes = joint(head, 0, 0.025, 0.244),
    e = part(eyes)
  for (const s of [-1, 1]) {
    e(s * 0.151, -0.052, 0, 0.078, 0.107, 0.028, eye)
    e(s * 0.151, -0.042, 0, 0.103, 0.083, 0.028, eye)
    e(s * 0.151, -0.046, 0.016, 0.063, 0.024, 0.009, 0x995431)
    e(s * 0.151 - 0.017, 0.014, 0.021, 0.036, 0.033, 0.013, 0xfffefd)
    e(s * 0.151 + 0.019, -0.027, 0.023, 0.016, 0.014, 0.009, milk)
  }

  const legs: T.Group[] = []
  for (const front of [1, -1])
    for (const side of [-1, 1]) {
      const leg = joint(rig, side * 0.138, 0.302, front * 0.216 - 0.06),
        paw = part(leg)
      paw(0, -0.224, 0, 0.137, 0.25, 0.154, front > 0 ? apricot : ginger)
      paw(0, -0.259, 0.003, 0.138, 0.136, 0.157, milk)
      paw(0, -0.302, 0.024, 0.16, 0.087, 0.191, milk)
      paw(0, -0.302, 0.03, 0.162, 0.024, 0.187, cream)
      legs.push(leg)
    }
  // A striped tail bends at the base and curls back at its white tip.
  const tail = joint(torso, 0, 0.014, -0.304),
    t = part(tail)
  t(0, -0.032, -0.106, 0.142, 0.127, 0.253, ginger)
  t(0, 0.007, -0.206, 0.147, 0.151, 0.135, marmalade)
  t(0, 0.116, -0.238, 0.142, 0.167, 0.134, apricot)
  const tip = joint(tail, 0, 0.242, -0.236),
    f = part(tip)
  f(0, -0.012, 0, 0.139, 0.092, 0.133, marmalade)
  f(0, 0.078, 0.009, 0.145, 0.141, 0.133, ginger)
  f(0, 0.187, 0.038, 0.146, 0.119, 0.158, milk)
  f(0, 0.236, 0.109, 0.14, 0.108, 0.124, milk)

  const mesh = blocks.bake()
  mesh.name = 'kitten-fur'
  mesh.castShadow = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.55, 0), 1.22)
  root.add(mesh)
  const matrix = new T.Matrix4()
  function animate(time: number, moving: boolean) {
    const step = time * 15.8
    const bounce = moving ? 0.026 * Math.sin(step) ** 2 : 0.008 * Math.sin(time * 2.83)
    const look = moving ? 0 : ((1 - Math.cos(time * 1.8)) * 0.5) ** 3
    torso.position.y = 0.32 + bounce
    torso.rotation.z = moving ? Math.sin(step) * 0.034 : 0
    head.rotation.set(
      -0.092 - look * 0.22 + (moving ? 0.038 * Math.sin(step * 2) : 0),
      moving ? 0.036 * Math.sin(step) : 0.16 * Math.sin(time * 1.27),
      look * 0.125 * Math.sin(time * 0.95),
    )
    const cycle = (time + 1.27) % 7.6
    const blink = Math.min(Math.abs(cycle - 3), Math.abs(cycle - 6.34), Math.abs(cycle - 6.71))
    eyes.scale.y = 0.095 + 0.905 * T.MathUtils.smoothstep(blink, 0.014, 0.092)
    bell.rotation.z = 0.085 * Math.sin(3 * time) + (moving ? 0.29 * Math.sin(step) : 0)
    tail.rotation.z = -0.42 + 0.46 * Math.sin(time * (moving ? 4.25 : 2.47))
    tail.rotation.x = -0.098 + 0.102 * Math.cos(time * 3.4)
    tip.rotation.z = -0.21 + 0.45 * Math.sin(time * (moving ? 4.25 : 2.47) - 0.72)
    tip.rotation.x = 0.18 + 0.14 * Math.cos(time * 2.24)
    for (let i = 0; i < 4; i++) {
      const phase = step + (i === 0 || i === 3 ? 0 : Math.PI)
      const angle = moving ? 0.48 * Math.cos(phase) : 0
      const lift = moving ? 0.083 * Math.max(0, Math.sin(phase)) : 0
      const leg = legs[i]
      leg.rotation.x = angle
      // Compensate for toe length on the planted half of each diagonal step.
      leg.position.y = 0.302 * Math.cos(angle) + Math.abs(Math.sin(angle)) * (angle > 0 ? 0.1235 : 0.0715) + lift
    }
    rig.updateMatrixWorld(true)
    for (let i = 0; i < joints.length; i++) {
      matrix.multiplyMatrices(joints[i].matrixWorld, blocks.entries[i][0])
      mesh.setMatrixAt(i, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  animate(0, false)
  return { root, animate }
}
