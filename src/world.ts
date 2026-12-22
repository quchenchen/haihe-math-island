import * as T from 'three'
import { makeFerry, makePassenger, fillFerry } from './models'
import { island, headland, buoy, Bricks } from './islands'
import { skyline } from './sky'
import { flatBuild, flatMap } from './flat'

type Point = { x: number; y: number }
export type View = {
  remaining: number[]
  count: number
  dock: number
  building: boolean
  blocks: number[][]
  cursor: number
  rotation: number
  sailing: boolean
}
export const paints = [
  '#fff0ca',
  '#ef6539',
  '#ba773d',
  '#77bf36',
  '#ffc332',
  '#23b3ee',
  '#fc858b',
  '#37ceaf',
  '#a387f5',
  '#fff3a0',
]
export const names = ['白墙', '红瓦', '原木', '绿叶', '船灯', '蓝窗', '樱花', '碧玉', '紫晶', '星光']
const world = document.querySelector<HTMLCanvasElement>('#world')!
const bg = document.querySelector<HTMLCanvasElement>('#horizon')!
const pins = document.querySelector<HTMLElement>('#pins')!

const rect = () => world.getBoundingClientRect()
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10000)
const ocean = new T.Scene()
let renderer: T.WebGLRenderer | undefined
let fallback: CanvasRenderingContext2D | null
const point = (x: number, y: number) => ({ x, y })
let w = 0,
  h = 0,
  p = 0,
  ports: Point[] = [],
  moor: Point[] = [],
  home: Point = point(0, 0)
let grid: Point = point(0, 0),
  cell = 0,
  edge = 0,
  compact = false,
  tiny = false
let target: Point = home,
  start: Point = home,
  boatAt: Point = home,
  moved = 0
const baseAngle = 0.52
const wave = new T.Group(),
  piers: T.Group[] = [],
  land: T.Group[] = [],
  crowds: T.Group[][] = []
const floats: T.Object3D[] = []
const yard = new T.Group()
let ferry: T.Group
let sun: T.DirectionalLight
let state: View,
  last = -3
let precount = -1
const pick = new T.Raycaster()
let lean = false
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 49 * 6)
let mark: T.LineSegments
const unproject = (pt: Point) => new T.Vector3(pt.x - w * 0.5, 0, (pt.y - h * 0.5) / Math.sin(baseAngle))
const pickable: number[] = []
export const isFlat = () => !renderer

function initScene() {
  const gl = world.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'default' })
  if (!gl) {
    fallback = world.getContext('2d')
    return
  }
  renderer = new T.WebGLRenderer({ canvas: world, context: gl, alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  sun = new T.DirectionalLight(0xfff3d7, 2.28)
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.65
  sun.shadow.radius = 2
  sun.castShadow = true
  ocean.add(new T.HemisphereLight(0xfffeff, 0xaddff6, 1.97), sun)
  const light = new T.DirectionalLight(0xd2f4ff, 0.64)
  light.position.set(5, 2, -3)
  ocean.add(light, wave, yard)
  const models = Array.from({ length: 12 }, (_, i) => makePassenger(i))
  for (let i = 0; i < 3; i++) {
    const obj = island(i)
    wave.add(obj)
    piers.push(obj)
    const people: T.Group[] = []
    for (let j = 0; j < 20; j++) {
      const guy = models[(j + 5 * i) % 12].clone()
      guy.position.set(((j % 5) - 2) * 0.658, 0.826, 2.47 - Math.floor(j / 5) * 0.477)
      guy.rotation.y = Math.sin(3 * i + j) * 0.27
      guy.scale.setScalar(1.02)
      obj.add(guy)
      people.push(guy)
    }
    crowds.push(people)
  }
  for (let j of [-1, 1]) {
    const l = headland(j)
    ocean.add(l)
    land.push(l)
    const f = buoy(j === -1 ? 0xf35439 : 0xf95a2d)
    wave.add(f)
    floats.push(f)
  }
  ferry = makeFerry()
  wave.add(ferry)
  const b = new Bricks(),
    a = b.add.bind(b)
  a(0, -0.88, 0, 7.7, 0.14, 7.7, 0x91f4e9)
  a(0, -0.76, 0, 7.43, 0.22, 7.43, 0xffd381)
  a(0, -0.55, 0, 7.27, 0.46, 7.27, 0xba793d)
  a(0, -0.16, 0, 7.17, 0.14, 7.17, 0x548f29)
  mesh.castShadow = mesh.receiveShadow = true
  mark = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)),
    new T.LineBasicMaterial({ color: 0xffffff, depthTest: false }),
  )
  mark.renderOrder = 5
  yard.add(b.bake(), mesh, mark)
  // Rebuild GPU resources on Android if the browser releases a background tab's context.
  world.addEventListener('webglcontextrestored', () => {
    if (renderer) {
      renderer.shadowMap.needsUpdate = true
      layout()
    }
  })
}

function populate() {
  if (!renderer) return
  const obj = new T.Object3D(),
    color = new T.Color()
  let n = 0
  function add(i: number, j: number, col: string, base = false) {
    obj.position.set((i % 7) - 3, base ? -0.061 : j + 0.5, Math.floor(i / 7) - 3)
    obj.scale.set(0.977, base ? 0.116 : 0.985, 0.977)
    obj.updateMatrix()
    mesh.setMatrixAt(n, obj.matrix)
    mesh.setColorAt(n, color.set(col))
    pickable[n] = i
    n++
  }
  state.blocks.forEach((stack, i) => {
    const green = i % 2 ? '#a5cf45' : '#b4de52'
    add(i, 0, i === state.cursor ? '#ffe968' : green, true)
    stack.forEach((mat, j) => add(i, j, paints[mat]))
  })
  mesh.count = n
  mesh.instanceMatrix.needsUpdate = true
  mesh.instanceColor!.needsUpdate = true
  mesh.computeBoundingSphere()
  const i = state.cursor
  mark.visible = i !== -1
  if (i !== -1) {
    mark.position.set((i % 7) - 3, Math.max(0.05, state.blocks[i].length - 0.5), Math.floor(i / 7) - 3)
    mark.scale.y = state.blocks[i].length ? 1 : 0.09
  }
  yard.rotation.y = -0.47 + (state.rotation * Math.PI) / 2
  renderer.shadowMap.needsUpdate = true
}

function targetPoint() {
  if (state.sailing) return point(w + 4 * p, home.y - 0.7 * p)
  return state.dock < 0 ? home : moor[state.dock]
}
function layout() {
  const r = rect()
  if (!r.width || !r.height) return
  w = r.width
  h = r.height
  compact = w / h < 0.92
  tiny = h < 550
  const border = Number.parseFloat(getComputedStyle(document.body).getPropertyValue('--footer')) || 125
  edge = Math.max(h - border, 126)
  p = compact ? Math.min(w / 22.4, (edge - 46) / 22) : Math.min(w / 34.5, (edge - 18) / 16.35)
  const line = compact ? Math.min(h * 0.227, edge * 0.28) : Math.min(h * 0.245, edge * 0.335)
  const mid = compact ? Math.max(line + p * 3.65, edge * 0.415) : edge * 0.532
  const near = compact ? edge * 0.728 : edge * 0.697
  const dir = compact ? Math.min(w * 0.26, p * 5.65) : Math.min(w * 0.31, p * (tiny ? 13.6 : 11.1))
  home = point(w * 0.5, edge - p * (compact ? 1.67 : 1.28))
  ports = [point(w * 0.5 - dir, near), point(w * 0.5, mid), point(w * 0.5 + dir, near)]
  moor = ports.map((a, i) => point(a.x + [0.85, 0, -0.85][i] * p, Math.min(a.y + 4.59 * p, edge - p * 1.14)))
  grid = point(w * 0.5, edge * 0.61)
  cell = Math.min(w * 0.092, (edge - 45) * (renderer ? 0.096 : 0.091))
  skyline(bg, w, h, line)
  for (let i = 0; i < 3; i++) {
    const btn = pins.querySelector<HTMLElement>('[data-dock="' + i + '"]')!
    const lev = ports[i]
    btn.style.left = lev.x + 'px'
    const floor = i === 1 ? (tiny ? 37 : compact ? 90 : 64) : 0
    const usual = lev.y - p * [6.13, 5.37, 5.65][i]
    btn.style.top = Math.max(floor, usual) + 'px'
  }
  const moving = targetPoint()
  boatAt = start = target = moving
  moved = performance.now() - 2000
  buildPath()
  if (renderer) {
    renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, lean ? 1 : 2, Math.sqrt((lean ? 900000 : 2100000) / (w * h))),
    )
    renderer.setSize(w, h, false)
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = h / 2
    camera.bottom = -h / 2
    camera.far = h * 12
    camera.position.set(0, Math.sin(baseAngle) * h * 4, Math.cos(baseAngle) * h * 4)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sun.position.set(-0.64 * h, h * 1.55, h * 0.68)
    const span = Math.max(w, h) * 0.73
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.1, far: h * 5 })
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
    piers.forEach((obj, i) => {
      obj.position.copy(unproject(ports[i]))
      obj.scale.setScalar(p)
      obj.rotation.y = [0.215, -0.035, -0.215][i]
    })
    land.forEach((obj, i) => {
      obj.position.copy(
        unproject(point(w * i + (i ? 1 : -1) * p * (compact ? 1.35 : 1.75), edge + p * (compact ? 0.46 : -0.05))),
      )
      obj.scale.setScalar(p * (compact ? 0.9 : 0.86))
      floats[i].position.copy(unproject(point(w / 2 + (i ? 1 : -1) * dir * 0.54, near + p * 2.9)))
      floats[i].scale.setScalar(p * (compact ? 0.95 : 1.15))
    })
    yard.position.copy(unproject(grid))
    yard.scale.setScalar(cell)
  } else {
    const d = Math.min(2, devicePixelRatio || 1)
    world.width = w * d
    world.height = h * d
    fallback!.setTransform(d, 0, 0, d, 0, 0)
  }
  draw(performance.now())
}

function buildPath() {
  const path = pins.querySelector<SVGSVGElement>('svg.routes')!
  path.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
  const from = state.dock < 0 ? home : moor[state.dock]
  path.innerHTML = ports
    .map((to, i) => {
      if (state.dock === i) return ''
      const end = point(to.x + [0.62, 0, -0.62][i] * p, to.y + 2.11 * p)
      const dir = (end.x - from.x) / p
      const sx = from.x,
        sy = from.y - 0.42 * p
      let bend = i === 1 || state.dock === 1 ? -0.85 : 1.35
      if (Math.abs(dir) > 13) bend = -0.96
      const d =
        'M ' +
        sx +
        ',' +
        sy +
        ' Q ' +
        ((sx + end.x) * 0.5 + bend * p) +
        ',' +
        (Math.max(sy, end.y) + p * (Math.abs(dir) > 13 ? -0.25 : 0.42)) +
        ' ' +
        end.x +
        ',' +
        end.y
      return (
        '<path d="' +
        d +
        '" stroke="#ffffff" stroke-width="' +
        Math.max(3.3, p * 0.146) +
        '" stroke-dasharray=".1 ' +
        Math.max(10, p * 0.44) +
        '" stroke-linecap="round" fill="none"/>'
      )
    })
    .join('')
}

function draw(now: number) {
  const sec = calm ? 0 : now / 1000
  let t = calm ? 1 : Math.max(0, Math.min(1, (now - moved) / (state.sailing ? 1080 : 680)))
  t = t * t * (3 - 2 * t)
  const a = t * (1 - t)
  boatAt = point(
    start.x * (1 - t) + target.x * t,
    start.y * (1 - t) + target.y * t + p * a * (state.sailing ? 4 : 2.2),
  )
  const y = boatAt.y + Math.sin(sec * 2.65) * 1.8
  if (renderer) {
    ferry.position.copy(unproject(point(boatAt.x, y)))
    const mag = compact ? 1.49 : 1.27
    ferry.scale.setScalar(p * (state.dock === -1 ? mag : 1.06))
    ferry.rotation.set(
      0.022 * Math.sin(sec * 2.65),
      -0.31 + Math.sin(sec) * 0.029 + (start.x > target.x ? -9.7 : 1.1) * a,
      0.018 * Math.cos(sec * 2.31),
    )
    floats.forEach((b, i) => {
      b.position.y = Math.sin(3 * sec + 2 * i) * 0.046 * p
      b.rotation.z = 0.09 * Math.cos(3 * sec + 2 * i)
    })
    renderer.render(ocean, camera)
  } else {
    const c = fallback!
    c.clearRect(0, 0, w, h)
    if (state.building) flatBuild(c, grid.x, grid.y, cell * 1.23, state.blocks, paints, state.cursor)
    else flatMap(c, p, ports, point(boatAt.x, y), state.remaining, state.count)
  }
  const wake = pins.querySelector<HTMLElement>('#wake')!
  wake.style.transform =
    'translate(' + boatAt.x + 'px,' + (y - 2) + 'px) scale(' + (p * (state.dock < 0 ? 1.2 : 1)) / 35 + ')'
}
export function sync(view: View) {
  const changed = state?.building !== view.building || state?.sailing !== view.sailing
  state = view
  if (!w) return
  if (last !== state.dock || changed || state.sailing) {
    last = state.dock
    start = boatAt
    target = targetPoint()
    moved = performance.now()
    buildPath()
  }
  if (renderer) {
    wave.visible = !state.building
    yard.visible = state.building
    if (state.building) populate()
    else {
      if (precount !== state.count || changed) {
        fillFerry(ferry, state.count)
        precount = state.count
      }
      crowds.forEach((group, i) => group.forEach((g, j) => (g.visible = j < state.remaining[i])))
      renderer.shadowMap.needsUpdate = true
    }
  }
  draw(performance.now())
}
export function hit(x: number, y: number) {
  if (state.building) {
    if (!renderer) {
      const i = Math.floor((x - grid.x) / (cell * 1.23) + 3.5),
        j = Math.floor((y - grid.y) / (cell * 1.23) + 3.5)
      return i >= 0 && i < 7 && j >= 0 && j < 7 ? j * 7 + i : -1
    }
    pick.setFromCamera(new T.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera)
    const id = pick.intersectObject(mesh, false)[0]?.instanceId
    return id === undefined ? -1 : pickable[id]
  }
  let best = Infinity,
    idx = -1
  ports.forEach((a, i) => {
    const length = ((x - a.x) / (p * 5.1)) ** 2 + ((y - a.y + p * 1.34) / (p * 4.73)) ** 2
    if (length < 1 && length < best) {
      best = length
      idx = i
    }
  })
  return idx
}

export function launch(view: View) {
  initScene()
  state = view
  layout()
  sync(view)
  let then = 0,
    slow = 0
  const modal = document.querySelector<HTMLDialogElement>('#popup')!
  const playtime = document.querySelector<HTMLDialogElement>('#playtime')!
  function tick(now: number) {
    if (
      !document.body.classList.contains('roaming') &&
      !document.hidden &&
      !state.building &&
      !modal.open &&
      !playtime.open &&
      !calm
    ) {
      const moving = now - moved < 1120
      const delay = moving ? 31 : lean ? 125 : 46
      const elapsed = now - then
      if (elapsed >= delay) {
        // Reduce fill rate on slow devices without moving hit targets.
        if (renderer && !lean && elapsed > 95 && elapsed < 500) slow++
        if (renderer && slow >= 12 && !lean) {
          lean = true
          renderer.shadowMap.enabled = false
          renderer.setPixelRatio(Math.min(1, Math.sqrt(900000 / (w * h))))
        }
        draw(now)
        then = now
      }
    }
    requestAnimationFrame(tick)
  }
  new ResizeObserver(layout).observe(world)
  requestAnimationFrame(tick)
}
