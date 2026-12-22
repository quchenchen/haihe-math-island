import { advance, clear, safeSpawn, support, type Walker } from './collision'
import { makeQuay } from './harbor/scenery'
import { makeKitten } from './kitten'
import { mailFleet } from './daily/balloons'
import { makeBuddy } from './daily/buddies'
import { createSky, skyPlan } from './daily/sky-view'
import { nearbyPost, nearestSite, posts, sites, targetPost } from './daily/sky-map'
import { complete, routes } from './daily/route'
import * as T from 'three'
import { Bricks } from './islands'
import { createCity, guideSpot, loot, places, walkable, starRoute, onLand } from './city'
import { lights, type Progress } from './progress'

const staticClear: Walker = walkable

function avatar() {
  const root = new T.Group()
  function part() {
    const v = new Bricks()
    return { v, add: v.add.bind(v) }
  }
  const { v, add: b } = part()
  b(0, 0.48, 0, 0.55, 0.67, 0.37, 0x1689a3)
  b(0, 1.09, 0, 0.61, 0.16, 0.44, 0xec4826)
  b(0.15, 0.83, 0.22, 0.19, 0.33, 0.08, 0xff6b29)
  b(0, 1.19, 0, 0.72, 0.64, 0.62, 0xffbf84)
  b(0, 1.34, -0.25, 0.77, 0.52, 0.21, 0x562f20)
  b(0, 1.73, 0, 0.77, 0.16, 0.69, 0x623524)
  b(-0.21, 1.6, 0.29, 0.33, 0.21, 0.09, 0x70351d)
  for (let s of [-1, 1]) {
    b(s * 0.17, 1.44, 0.32, 0.093, 0.143, 0.042, 0x243953)
    b(s * 0.28, 1.37, 0.32, 0.12, 0.069, 0.031, 0xff8763)
    b(s * 0.34, 1.48, 0, 0.09, 0.33, 0.53, 0x74381c)
  }
  b(0, 1.81, 0.046, 0.94, 0.121, 0.88, 0x174878)
  b(0, 1.93, 0, 0.83, 0.23, 0.74, 0xfff8db)
  b(0, 2, 0.391, 0.23, 0.16, 0.06, 0xffb40b)
  const coat = v.bake()
  root.add(coat)
  const limbs: T.Group[] = []
  for (const s of [-1, 1]) {
    const { v, add: b } = part()
    b(0, -0.48, 0, 0.217, 0.44, 0.27, 0x235073)
    b(0, -0.52, 0.035, 0.232, 0.17, 0.32, 0x764828)
    b(0, -0.53, 0.035, 0.25, 0.07, 0.35, 0xf6dab3)
    const leg = new T.Group()
    leg.add(v.bake())
    leg.position.set(s * 0.146, 0.55, 0)
    limbs.push(leg)
    root.add(leg)
  }
  for (const s of [-1, 1]) {
    const { v, add: b } = part()
    b(0, -0.34, 0, 0.223, 0.37, 0.29, 0x22abc2)
    b(0, -0.565, 0, 0.21, 0.25, 0.256, 0xffb981)
    b(0, -0.36, 0, 0.24, 0.081, 0.292, 0xffe9c2)
    const arm = new T.Group()
    arm.add(v.bake())
    arm.position.set(s * 0.39, 1.09, 0)
    limbs.push(arm)
    root.add(arm)
  }
  const cap = new Bricks()
  cap.add(0, 2.05, 0, 0.89, 0.18, 0.77, 0xffbc20)
  cap.add(0, 2.21, 0, 0.48, 0.23, 0.45, 0xffde38)
  const hat = cap.bake()
  root.add(hat)
  const packs = [0xffca32, 0xff6622].map((col) => {
    const bag = new Bricks()
    bag.add(0, 0.53, -0.25, 0.54, 0.55, 0.26, col)
    bag.add(0, 0.56, -0.391, 0.38, 0.24, 0.079, 0xd47425)
    bag.add(0, 0.85, -0.37, 0.55, 0.1, 0.085, 0xffefab)
    bag.add(0, 0.78, -0.43, 0.13, 0.17, 0.06, 0x99511d)
    const mesh = bag.bake()
    root.add(mesh)
    return mesh
  })
  return { root, limbs, hat, packs }
}

export type Hooks = {
  get: () => Progress
  save: () => void
  active: () => boolean
  arrival: (i: number) => void
  pick: (kind: number) => void
  route: (step: number, time: number) => void
  near: (i: number) => void
  island: (day: number, post: number, near: boolean) => void
  say: (s: string) => void
}
export function roam(canvas: HTMLCanvasElement, hooks: Hooks) {
  const labels = Array.from(document.querySelectorAll<HTMLElement>('.place-tag'))
  const stick = document.querySelector<HTMLElement>('#joystick')!
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(54, 1, 0.08, 142)
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  const renderer = gl ? new T.WebGLRenderer({ canvas, alpha: true, context: gl, antialias: true }) : null
  const ctx = gl ? null : canvas.getContext('2d')
  let w = 1,
    h = 1,
    downscale = false
  const city = renderer ? createCity(scene) : null
  const town = new T.Group()
  if (city) town.add(...scene.children)
  scene.add(town)
  const companion = renderer ? makeBuddy(scene) : null
  const mailTag = document.querySelector<HTMLElement>('#dy-tag')!
  let sky: ReturnType<typeof createSky> | undefined
  let site = -1,
    letter = -1,
    beside = false
  const balloons = city ? mailFleet(scene) : null
  let stamps: boolean[] = []
  const you = avatar(),
    pet = makeKitten()
  pet.root.visible = false
  scene.add(pet.root)
  let adopted = false,
    catWalking = false
  let x = 0,
    z = 8,
    yaw = 0,
    pitch = 0.229,
    height = 0,
    vy = 0,
    time = 0,
    first = false,
    face = Math.PI
  let day: boolean | undefined
  const hue = new T.HemisphereLight(0xfffdf7, 0xb5d2e7, 1.9),
    sun = new T.DirectionalLight(0xfff2d1, 2.32)
  if (renderer) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
  }
  sun.position.set(-15, 30, 12)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.032
  sun.shadow.bias = -0.0003
  Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 88 })
  sun.shadow.camera.updateProjectionMatrix()
  you.root.traverse((m) => {
    m.castShadow = false
  })
  scene.add(sun, sun.target, hue, you.root)
  const shade = new T.Mesh(
    new T.CircleGeometry(0.53, 16),
    new T.MeshBasicMaterial({ color: 0x264558, transparent: true, opacity: 0.29, depthWrite: false }),
  )
  shade.rotation.x = -Math.PI / 2
  scene.add(shade)
  const target = new T.Mesh(new T.RingGeometry(0.245, 0.33, 22), new T.MeshBasicMaterial({ color: 0xfffcde }))
  target.rotation.x = -Math.PI / 2
  target.visible = false
  scene.add(target)
  const trail = Array.from({ length: 11 }, (_, i) => {
    const m = new T.Mesh(
      new T.BoxGeometry(0.22, 0.075, 0.22),
      new T.MeshBasicMaterial({ color: [0xfa595c, 0xffa333, 0xffe751, 0x36e489, 0x57cefa, 0xa55fe8][i % 6] }),
    )
    scene.add(m)
    m.visible = false
    return m
  })
  const rings = starRoute.map(() => {
    const m = new T.Mesh(new T.TorusGeometry(1.45, 0.14, 6, 28), new T.MeshBasicMaterial({ color: 0xffcf21 }))
    scene.add(m)
    m.visible = false
    return m
  })
  const quay = makeQuay(scene)
  const buildGeometry = new T.BoxGeometry()
  const brickwork = new T.InstancedMesh(buildGeometry, new T.MeshLambertMaterial(), 144 * 7 + 144)
  brickwork.receiveShadow = true
  brickwork.castShadow = true
  scene.add(brickwork)
  const colors = [0xffe8b2, 0xef6637, 0xa46734, 0x50aa31, 0xffca28, 0x23b3ee, 0xfc858b, 0x22d6af, 0xa387f5, 0xfff4aa]
  function builds() {
    let n = 0
    const m = new T.Matrix4(),
      col = new T.Color()
    hooks.get().builds.forEach((stack, i) => {
      for (let j = -1; j < stack.length; j++) {
        m.makeScale(0.978, j < 0 ? 0.055 : 0.992, 0.978)
        m.setPosition(28.5 + (i % 12), j < 0 ? 0.033 : j + 0.56, -0.5 + Math.floor(i / 12))
        brickwork.setMatrixAt(n, m)
        brickwork.setColorAt(
          n,
          col.set(j < 0 ? ((i + Math.floor(i / 12)) % 2 ? 0x99db3f : 0xc8e96a) : colors[stack[j]]),
        )
        n++
      }
    })
    brickwork.count = n
    brickwork.instanceMatrix.needsUpdate = true
    brickwork.instanceColor!.needsUpdate = true
    brickwork.computeBoundingSphere()
    if (renderer) renderer.shadowMap.needsUpdate = true
  }
  // The lantern-festival finale is earned by the multi-step inventory puzzle.
  const sparks = new T.InstancedMesh(
    new T.BoxGeometry(0.21, 0.21, 0.21),
    new T.MeshBasicMaterial({ fog: false }),
    108,
  )
  const flares = [0xffb524, 0xfff087, 0xff695d, 0x9afffa, 0xffcfda, 0xc896ff]
  for (let j = 0; j < 108; j++) sparks.setColorAt(j, new T.Color(flares[Math.floor(j / 18)]))
  const burst = new T.Matrix4()
  sparks.frustumCulled = false
  sparks.visible = false
  scene.add(sparks)
  function showLights() {
    sparks.visible = !!hooks.get().bonus[3] && !day
    if (!sparks.visible) return
    for (let i = 0; i < 108; i++) {
      const j = Math.floor(i / 18),
        a = (i * Math.PI) / 9
      const t = ((time + j * 1.6) % 4) / 4
      const r = Math.sin(t * 1.8) * (2 + (j % 3))
      const k = Math.max(0.04, 1 - t * t)
      const x0 = [-10, 9, 1, 16, -18, -4][j]
      const top = 10 + 4 * (j % 3)
      burst.makeScale(k, k, k)
      burst.setPosition(x0 + r * Math.cos(a), top + Math.sin(a) * r - 4 * t * t, -19 - (j % 3) * 3)
      sparks.setMatrixAt(i, burst)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
  let collected = false,
    unlocked = false,
    lightCount = 0
  let to: { x: number; z: number } | null = null,
    at = -1,
    moving = false,
    step = 0,
    autowalk = -1
  const d2 = (a: number, b: number) => Math.hypot(a - x, b - z)
  function stop() {
    to = null
    target.visible = false
    autowalk = -1
  }
  function write() {
    const p = hooks.get()
    p.position = [x, z, +yaw.toFixed(5)]
    const floor = support(p.builds, x, z)
    if (floor && height >= floor) p.standOn = floor
    else delete p.standOn
    hooks.save()
  }
  function locate(force = false) {
    const index = nearestSite(x, z)
    const changed = index !== site
    if (!changed && index < 0 && !force) return
    if (changed || force) {
      site = index
      if (site >= 0 && renderer) sky ??= createSky(scene)
      town.visible = site < 0
      if (sky) {
        sky.root.visible = site >= 0
        if (site >= 0) sky.sync(hooks.get().daily)
      }
      const centre = sites[site]
      sun.target.position.set(centre?.x ?? 0, 0, centre?.z ?? 0)
      sun.position.set(sun.target.position.x - 15, 30, sun.target.position.z + 12)
      if (renderer && changed) renderer.shadowMap.needsUpdate = true
      if (changed) {
        at = -1
        hooks.near(-1)
        trail.forEach((m) => (m.visible = false))
      }
    }
    const near = nearbyPost(x, z)
    const active = site < 0 ? -1 : near >= 0 ? near : targetPost(hooks.get().daily, site)
    if (changed || force || active !== letter || beside !== near >= 0) {
      letter = active
      beside = near >= 0
      hooks.island(site, letter, beside)
      if (site < 0) mailTag.hidden = true
    }
  }
  function update(reset = false) {
    const p = hooks.get()
    if (reset) {
      const [px, pz, pr] = p.position
      const spot = safeSpawn(p.builds, staticClear, px, pz, p.standOn)
      x = spot.x
      z = spot.z
      height = spot.height
      vy = 0
      yaw = pr
      stop()
      if (px !== x || pz !== z || height !== (p.standOn ?? 0)) write()
      builds()
    }
    quay.sync(p.harbor)
    companion?.equip(p.daily?.buddy ?? 0)
    locate(true)
    balloons?.sync(p.daily)
    if (!city) stamps = routes.map((_, i) => !!p.daily && complete(p.daily, i))
    adopted = !!p.harbor?.log.count || !!p.daily?.marks.some((m) => m.won) || p.marks.some((m) => m.wins > 0)
    if (adopted && (reset || !pet.root.visible)) placePet()
    pet.root.visible = adopted
    const flags = lights(p)
    lightCount = flags.filter(Boolean).length
    unlocked = lightCount === 6
    if (!unlocked && z < -15.12) {
      z = -14
      x = 0
      write()
    }
    if (city) {
      const tiles = p.wharf?.tiles
      const ink = [0xfff5da, 0x1896da, 0xffbe26]
      for (let i = 0; i < 100; i++) {
        const dx = Math.abs((i % 10) - 4.5),
          y = Math.floor(i / 10)
        const fill =
          tiles?.[i] ??
          (y === 8 || (y === 6 && dx < 3) || (y === 5 && dx < 4)
            ? 1
            : y < 5 && dx <= Math.min(y - 0.25, 5 - y)
              ? 2
              : 0)
        city.mosaic.setColorAt(i, new T.Color(ink[fill]))
      }
      city.mosaic.instanceColor!.needsUpdate = true
      city.mosaic.userData.version = (city.mosaic.userData.version || 0) + 1
      city.gems.forEach((m, i) => (m.visible = !p.picked.includes(i)))
      city.banners.forEach((m, i) => {
        m.visible = flags[i]
        city.beacons[i].visible = flags[i]
      })
      city.barrier.visible = !unlocked
    }
    you.packs[0].visible = !p.worn[1]
    you.packs[1].visible = p.worn[1]
    you.hat.visible = p.worn[3]
    if (day !== p.day) {
      day = p.day
      canvas.style.background = day
        ? 'linear-gradient(#54bcf5,#beefff 54%,#fff8df)'
        : 'linear-gradient(#1d245e,#6565b6 46%,#ffa87c)'
      scene.fog = new T.Fog(day ? 0xbceffd : 0x6c72af, day ? 23 : 17, day ? 68 : 52)
      hue.color.set(day ? 0xfffdf7 : 0xacbcff)
      hue.intensity = day ? 1.9 : 1.24
      sun.color.set(day ? 0xfff2d1 : 0xffcb91)
      sun.intensity = day ? 2.32 : 1.25
    }
  }
  function jump() {
    if (vy === 0 && Math.abs(height - support(hooks.get().builds, x, z)) < 0.001) {
      vy = hooks.get().worn[1] ? 9 : 6.2
    }
  }
  function resize() {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    w = r.width
    h = r.height
    cam.aspect = w / h
    cam.fov = w < h ? 76 : 69
    cam.updateProjectionMatrix()
    const d = Math.min(
      devicePixelRatio || 1,
      downscale ? 1 : 1.85,
      Math.sqrt((downscale ? 820000 : 1950000) / (w * h)),
    )
    if (renderer) {
      renderer.setPixelRatio(d)
      renderer.setSize(w, h, false)
    } else if (ctx) {
      canvas.width = w * d
      canvas.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
    }
  }
  let overlook = false
  function go(i: number) {
    if (i === 7 && !unlocked) {
      hooks.say('六站的灯全部亮起后，宝岛的桥就会开放。')
      return
    }
    if (racing) {
      race(false)
    }
    const s = guideSpot(i),
      r = places[i].r
    x = s.x + Math.sin(r) * 2.7
    z = s.z + Math.cos(r) * 2.7
    if (i === 6) {
      x = 0
      z = 8
    }
    if (i === 7) {
      x = -1.4
      z = -28.3
    }
    if (i === 8) {
      x = 34
      z = 12.55
    }
    if (i === 9) {
      x = 1.82
      z = 16.75
    }
    overlook = i === 8 && !!hooks.get().harbor?.districts.length
    if (overlook) first = false
    yaw = overlook ? -0.54 : -r
    pitch = overlook ? 0.65 : i === 8 ? 0.52 : i === 6 ? 0.229 : i === 7 ? 0.49 : i === 9 ? 0.36 : 0.315
    face = Math.PI + r
    height = vy = 0
    stop()
    locate()
    write()
  }
  function fly(i: number) {
    const goal = sites[i]
    if (!goal) return
    if (racing) race(false)
    stop()
    release()
    x = goal.x
    z = goal.z + 8.5
    first = overlook = false
    yaw = 0
    pitch = 0.214
    face = Math.PI
    height = vy = 0
    locate(true)
    if (adopted) placePet()
    // If the next puzzle opens immediately the regular world loop is paused.
    // Draw the arrival once so it shows the new island behind the sheet.
    if (w > 1 && h > 1) animate()
    write()
  }
  let racing = false,
    elapsed = 0
  function race(start: boolean) {
    stop()
    racing = start
    step = 0
    elapsed = 0
    rings.forEach((m) => (m.visible = false))
    if (start) {
      x = 0
      z = 5
      locate()
      yaw = 0
      pitch = 0.33
      first = false
      hooks.route(0, 0)
    } else hooks.route(-1, 0)
  }
  function toggle() {
    if (!renderer) {
      hooks.say('当前为平面地图。点地面移动，点站名接任务。')
      return false
    }
    first = !first
    pitch = first ? 0.105 : 0.229
    return first
  }
  const keys = new Set<string>()
  let joyX = 0,
    joyY = 0,
    id = -1,
    drag = -1,
    ox = 0,
    oy = 0,
    turn = 0,
    tilt = 0
  function release() {
    keys.clear()
    joyX = joyY = 0
    id = drag = -1
    stick.firstElementChild!.setAttribute('style', '')
  }
  window.addEventListener('blur', release)
  window.addEventListener('keydown', (e) => {
    if (!hooks.active()) return
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault()
    keys.add(e.code)
    if (e.repeat) return
    if (e.code === 'Space') jump()
    if (!racing && e.code === 'KeyE' && letter >= 0) {
      if (beside) hooks.arrival(places.length + letter)
      else document.querySelector<HTMLButtonElement>('#dy-read')?.click()
    } else if (!racing && e.code === 'KeyE' && at >= 0) hooks.arrival(at)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const stickMove = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    const r = stick.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2
    const limit = Math.max(r.width * 0.32, Math.hypot(dx, dy))
    joyX = dx / limit
    joyY = dy / limit
    ;(stick.firstElementChild! as HTMLElement).style.transform =
      'translate(' + joyX * r.width * 0.29 + 'px,' + joyY * r.width * 0.29 + 'px)'
  }
  stick.onpointerdown = (e) => {
    e.preventDefault()
    stick.setPointerCapture(e.pointerId)
    id = e.pointerId
    stickMove(e)
    stop()
  }
  stick.onpointermove = stickMove
  stick.onlostpointercapture = () => {
    id = -1
    joyX = joyY = 0
    stick.firstElementChild!.setAttribute('style', '')
  }
  canvas.onpointerdown = (e) => {
    if (!hooks.active()) return
    canvas.setPointerCapture(e.pointerId)
    drag = e.pointerId
    ox = e.clientX
    oy = e.clientY
    turn = yaw
    tilt = pitch
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag || !renderer) return
    yaw = turn - (e.clientX - ox) * 0.006
    pitch = T.MathUtils.clamp(tilt + (e.clientY - oy) * 0.004, first ? -0.32 : 0.14, first ? 0.72 : 0.97)
  }
  canvas.onpointercancel = () => (drag = -1)
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const flatScale = () => Math.min(w / 33, h / 32)
  canvas.onpointerup = (e) => {
    if (e.pointerId !== drag) return
    drag = -1
    if (Math.hypot(e.clientX - ox, e.clientY - oy) > 9) return
    const dest = new T.Vector3()
    if (renderer) {
      ray.setFromCamera(new T.Vector2((ox / w) * 2 - 1, 1 - (oy / h) * 2), cam)
      if (site >= 0) {
        // A tap near the top of a box projects many metres beyond its base.
        // Hit-test the post itself before looking for a walking destination.
        const s = sites[site]
        let nearest = Infinity,
          hit = -1
        for (const [k, [u, v]] of posts.entries()) {
          const a = s.x + u,
            b = s.z + v
          const bounds = new T.Box3(new T.Vector3(a - 0.7, 0, b - 0.58), new T.Vector3(a + 0.7, 2.2, b + 0.58))
          if (ray.ray.intersectBox(bounds, dest)) {
            const distance = dest.distanceToSquared(cam.position)
            if (distance < nearest) {
              hit = k
              nearest = distance
            }
          }
        }
        if (hit >= 0) {
          hooks.arrival(places.length + site * 4 + hit)
          return
        }
      }
      if (!ray.ray.intersectPlane(plane, dest)) return
    } else dest.set(x + (ox - w * 0.5) / flatScale(), 0, z + (oy - h * 0.5) / flatScale())
    if (site >= 0) {
      const s = sites[site]
      const k = posts.findIndex(([a, b]) => Math.hypot(s.x + a - dest.x, s.z + b - dest.z) < 1.12)
      if (k >= 0) {
        hooks.arrival(places.length + site * 4 + k)
        return
      }
    }
    const i = racing
      ? -1
      : places.findIndex((_, i) => {
          const s = guideSpot(i)
          return Math.hypot(s.x - dest.x, s.z - dest.z) < 1.32
        })
    if (i >= 0 && at === i) {
      hooks.arrival(i)
      return
    }
    if (!clear(hooks.get().builds, staticClear, dest.x, dest.z, height)) {
      stop()
      return
    }
    to = dest
    autowalk = i
    target.position.set(to.x, 0.08, to.z)
    target.visible = true
  }
  const has = (k: string) => (keys.has(k) ? 1 : 0)
  function petGoal() {
    const grid = hooks.get().builds
    const dx = -1.27 * Math.cos(yaw) - 0.34 * Math.sin(yaw),
      dz = -1.27 * Math.sin(yaw) + 0.34 * Math.cos(yaw)
    if (support(grid, x, z, 0.34) > 0) {
      // Wait beside the platform instead of walking through its side.
      const foot = pet.root.position
      if (clear(grid, staticClear, foot.x, foot.z, 0, 0.34) && d2(foot.x, foot.z) < 4) return { x: foot.x, z: foot.z }
      return safeSpawn(grid, staticClear, x, z)
    }
    return advance({ x, z, height: 0, vy: 0 }, grid, staticClear, dx, dz, 0, 0.34)
  }
  function placePet() {
    const from = petGoal()
    pet.root.position.set(from.x, 0.04, from.z)
  }
  function simulate(dt: number) {
    const p = hooks.get()
    if (renderer) yaw += (has('KeyL') - has('KeyJ')) * dt * 2.3
    let xx = joyX + has('KeyD') + has('ArrowRight') - has('KeyA') - has('ArrowLeft')
    let zz = joyY + has('KeyS') + has('ArrowDown') - has('KeyW') - has('ArrowUp')
    if (Math.abs(xx) + Math.abs(zz) > 0.08) stop()
    const angle = renderer ? yaw : 0
    let vx = xx * Math.cos(angle) - zz * Math.sin(angle),
      vz = zz * Math.cos(angle) + xx * Math.sin(angle)
    if (to) {
      vx = to.x - x
      vz = to.z - z
      if (Math.hypot(vx, vz) < 0.26) {
        const i = autowalk
        stop()
        vx = vz = 0
        if (i >= 0) hooks.arrival(i)
      }
    }
    const dist = Math.hypot(vx, vz)
    const was = moving
    moving = dist > 0.05
    if (moving || racing || first || d2(34, 12.55) > 0.1) overlook = false
    const lastHeight = height
    if (moving) {
      face = Math.atan2(vx, vz)
      const v = Math.min(dt * (p.worn[0] ? 8.4 : 5.65), to ? dist : 100)
      const dx = (v * vx) / dist,
        dz = (v * vz) / dist
      const px = x,
        pz = z
      ;({ x, z, height, vy } = advance({ x, z, height, vy }, p.builds, staticClear, dx, dz, dt))
      if (z < -15.12 && !unlocked) {
        z = -15
        stop()
        if (!collected) hooks.say('海河大桥还缺 ' + (6 - lightCount) + ' 盏航灯。点地图去点灯吧！')
        collected = true
      }
      if (z > -13) collected = false
      if (Math.hypot(x - px, z - pz) < 0.0001) {
        if (to && vy === 0) hooks.say('这里有墙，沿着墙边绕过去吧。')
        if (vy === 0) stop()
        moving = false
      }
      if (p.worn[4]) {
        const a = trail[Math.floor(time * 20) % trail.length]
        a.position.set(x, height + 0.072, z)
        a.visible = true
      }
    }
    for (const m of trail)
      if (m.visible) {
        m.position.y -= dt * 0.065
        if (m.position.y < 0.02 || !p.worn[4]) m.visible = false
      }
    if (dist <= 0.05 && (vy !== 0 || height > 0)) {
      ;({ height, vy } = advance({ x, z, height, vy }, p.builds, staticClear, 0, 0, dt))
    }
    if (vy === 0 && lastHeight !== height && !moving) write()
    yaw = yaw % (Math.PI * 2)
    locate()
    if ((was && !moving) || (Math.abs(yaw - p.position[2]) > 0.15 && drag === -1 && !moving)) write()
    const near = places.map((_, i) => {
      const s = guideSpot(i)
      return d2(s.x, s.z)
    })
    const close = Math.min(...near)
    const i = close < 3.35 ? near.indexOf(close) : -1
    if (at !== i) {
      at = i
      hooks.near(at)
    }
    loot.forEach((l, i) => {
      if (d2(l.x, l.z) < (p.worn[2] ? 3.15 : 1.08) && !p.picked.includes(i)) {
        p.picked.push(i)
        p.bag[l.kind] = Math.min(1000000, p.bag[l.kind] + 1)
        if (city) city.gems[i].visible = false
        hooks.pick(l.kind)
        write()
      }
    })
    if (adopted) {
      const kitten = pet.root.position
      if (d2(kitten.x, kitten.z) > 9) placePet()
      const { x: tx, z: tz } = petGoal()
      const n = Math.min(1, dt * 5.4)
      const next = advance(
        { x: kitten.x, z: kitten.z, height: 0, vy: 0 },
        p.builds,
        staticClear,
        (tx - kitten.x) * n,
        (tz - kitten.z) * n,
        0,
        0.34,
      )
      catWalking = Math.hypot(next.x - kitten.x, next.z - kitten.z) > 0.012
      kitten.x = next.x
      kitten.z = next.z
      pet.root.rotation.y = catWalking
        ? Math.atan2(tx - kitten.x, tz - kitten.z)
        : Math.atan2(x - kitten.x, z - kitten.z) * 0.69
      pet.animate(time, catWalking)
    }
    if (racing) {
      elapsed += dt
      if (((elapsed * 10) | 0) !== (((elapsed - dt) * 10) | 0)) hooks.route(step, elapsed)
      const [a, b] = starRoute[step]
      const ring = rings[step]
      ring.visible = true
      ring.position.set(a, 1.4, b)
      ring.rotation.y = -yaw
      if (d2(a, b) < 1.7) {
        ring.visible = false
        step++
        if (step === starRoute.length) {
          racing = false
          const t = Math.round(elapsed * 100)
          p.best = Math.min(9999999, p.best ? Math.min(p.best, t) : t)
          p.bag[2] = Math.min(1000000, p.bag[2] + 4)
          p.picked = []
          write()
          update()
        }
        hooks.route(step, elapsed)
      }
    }
  }
  function position() {
    const dx = Math.sin(yaw),
      dz = -Math.cos(yaw)
    const rise = first ? 1.62 : 1.94
    let length = first ? 0 : w / h < 0.85 ? 7.38 : 6.44
    if (length) {
      for (let d = 0.14; d < length; d += 0.15) {
        const a = x - dx * d,
          c = z - dz * d
        if (
          onLand(a, c) &&
          (!staticClear(a, c, 0.17) ||
            support(hooks.get().builds, a, c, 0.19) > rise + height + Math.tan(pitch) * d - 0.13)
        ) {
          length = Math.max(0, d - 0.25)
          break
        }
      }
    }
    cam.position.set(x - dx * length, rise + height + Math.tan(pitch) * length, z - dz * length)
    cam.lookAt(x + dx * 2.3, rise + height - Math.tan(pitch) * 2.3, z + dz * 2.3)
    if (overlook) {
      const range = Math.max(11.6, 10.1 / cam.aspect)
      cam.position.set(34.7 - dx * range, 3.1 + Math.tan(pitch) * range, 5 - dz * range)
      cam.lookAt(34.7, 3.1, 5)
    }
    cam.updateMatrixWorld()
    if (city) {
      // Drop the wheel only when the camera has crossed it behind the avatar.
      const wheel = city.wheel.g,
        depth = wheel.position.z
      wheel.visible = (cam.position.z - depth) * (z - depth) > 0 && Math.abs(cam.position.z - depth) > 0.7
    }
    you.root.visible = !first && length > 1.28
    you.root.position.set(x, height + 0.041, z)
    you.root.rotation.y = face
    shade.position.set(x, support(hooks.get().builds, x, z) + 0.065, z)
    you.limbs.forEach(
      (m, i) => (m.rotation.x = (height > 0.05 ? 0.72 : moving ? Math.sin(time * 13) * 0.66 : 0) * [1, -1, -1, 1][i]),
    )
  }
  function positionTag(el: HTMLElement, a: number, b: number, y: number, show: boolean) {
    let tx = 0,
      ty = 0
    if (renderer) {
      const v = new T.Vector3(a, y, b).project(cam)
      tx = ((v.x + 1) * w) / 2
      ty = ((1 - v.y) * h) / 2
      show = show && v.z < 1 && v.z > 0
    } else {
      tx = w * 0.5 + (a - x) * flatScale()
      ty = h * 0.5 + (b - z) * flatScale() - 24
    }
    el.hidden = !(show && tx > 32 && tx < w - 32 && ty > 62 && ty < h - 69)
    if (w < 575 && show && ty > 98 && ty < h - 110 && tx > -35 && tx < w + 35) {
      tx = Math.max(51, Math.min(w - 51, tx))
      el.hidden = false
    }
    if (el === mailTag && (ty < 105 || ty > h - 85)) el.hidden = true
    if (!el.hidden)
      el.style.transform = 'translate(-50%,-100%) translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)'
  }
  function drawFlat(c: CanvasRenderingContext2D) {
    const s = flatScale()
    c.fillStyle = day ? '#3ec5e0' : '#4776a2'
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(w / 2 - x * s, h / 2 - z * s)
    c.scale(s, s)
    function rect(x: number, z: number, w: number, d: number, col: string) {
      c.fillStyle = col
      c.fillRect(x, z, w, d)
    }
    if (site >= 0) skyPlan(c, hooks.get().daily)
    else {
      rect(-23, -16, 46, 40, day ? '#a3d654' : '#539080')
      rect(-7, -37, 14, 12, '#87c252')
      rect(26, -3, 16, 16, '#9cce50')
      rect(22, 10, 6, 3.9, '#c58d52')
      rect(-2, -27, 4, 12, '#ce8d45')
      c.lineWidth = 2.5
      c.strokeStyle = '#ffdd94'
      c.beginPath()
      c.arc(0, 4, 12, 0, Math.PI * 2)
      c.stroke()
      rect(-1.45, -16, 2.9, 39, '#ffe0ac')
      rect(-22, 3.6, 44, 2.8, '#ffdda1')
      places.forEach((p, i) => {
        rect(p.x - 2.35, p.z - 1.8, 4.7, 3.6, '#ffedc6')
        rect(p.x - 2.35, p.z - 1.83, 4.7, 1.43, p.color)
        rect(p.x - 0.54, p.z + 0.35, 1.08, 1.47, '#8c523d')
        const a = guideSpot(i)
        rect(a.x - 0.33, a.z - 0.66, 0.66, 0.97, p.color)
      })
      hooks.get().builds.forEach((col, i) => {
        rect(
          28 + (i % 12),
          -1 + Math.floor(i / 12),
          0.98,
          0.98,
          col.length ? '#' + colors[col[col.length - 1]].toString(16).padStart(6, '0') : '#b9db68',
        )
      })
      quay.flat(rect)
      stamps.forEach((earned, i) => {
        if (!earned) return
        const a = (i % 2 ? 1 : -1) * (3.1 + Math.floor(i / 2) * 2.25)
        const b = 1.8 + (i % 3) * 0.48
        rect(a - 0.63, b - 0.8, 1.26, 1.1, routes[i].color)
        rect(a - 0.19, b - 0.8, 0.38, 1.1, '#fff5df')
        rect(a - 0.32, b + 0.53, 0.64, 0.36, '#984d28')
      })
      if (hooks.get().wharf?.tiles.length) {
        hooks
          .get()
          .wharf!.tiles.forEach((v, i) =>
            rect(
              ((i % 10) - 5) * 0.45,
              19.48 + Math.floor(i / 10) * 0.4,
              0.45,
              0.4,
              ['#fff3d8', '#1896da', '#ffbe26'][v],
            ),
          )
      }
      if (!unlocked) rect(-2.4, -16, 4.8, 0.37, '#d65032')
      loot.forEach((l, i) => {
        if (!hooks.get().picked.includes(i)) {
          rect(l.x - 0.35, l.z - 0.35, 0.75, 0.75, ['#ac5e30', '#63748a', '#ffc12d'][l.kind])
        }
      })
      if (racing) {
        const [a, b] = starRoute[step]
        c.strokeStyle = '#ffee22'
        c.lineWidth = 0.39
        c.beginPath()
        c.arc(a, b, 1.55, 0, Math.PI * 2)
        c.stroke()
      }
    }
    if (adopted) {
      const kitten = pet.root.position
      rect(kitten.x - 0.34, kitten.z - 0.33, 0.68, 0.66, '#ed7827')
      rect(kitten.x - 0.19, kitten.z, 0.38, 0.32, '#fff7db')
    }
    rect(x - 0.57, z - 0.65 - height * 0.2, 1.14, 1.53, '#186492')
    rect(x - 0.64, z - 1 - height * 0.2, 1.28, 0.88, '#ffbe72')
    if (hooks.get().daily?.buddy) {
      c.fillStyle = '#ffff9b'
      c.font = 'bold 1.15px system-ui'
      c.fillText('★', x + 0.65, z - 0.24)
    }
    c.restore()
  }
  function animate() {
    if (city && renderer) {
      if (site >= 0) sky?.animate(x, z, reduceMotion ? 0 : time)
      companion?.follow(x, height, z, yaw, reduceMotion ? 0 : time)
      const { wheel, boat, mascot, banners, gems } = city
      wheel.g.rotation.z = time * 0.074
      wheel.cabins.forEach((c) => (c.rotation.z = -wheel.g.rotation.z))
      mascot.rotation.y = Math.atan2(x - places[6].x, z - places[6].z)
      mascot.position.y = 0.04 + 0.088 * Math.sin(time * 2)
      boat.position.y = -1.47 + Math.sin(time) * 0.12
      boat.position.x = 15 + Math.cos(time * 0.22) * 6
      banners.forEach((m) => (m.rotation.y = time))
      gems.forEach((m, i) => {
        m.rotation.y = time * 1.32
        m.position.y = 0.28 + Math.sin(time * 2 + i) * 0.119
      })
      position()
      showLights()
      quay.animate(time)
      if (!reduceMotion) balloons?.drift(time)
      renderer.render(scene, cam)
    } else if (ctx) drawFlat(ctx)
    if (site >= 0 && letter >= 0) {
      const [u, v] = posts[letter % 4]
      const s = sites[site]
      positionTag(mailTag, s.x + u, s.z + v, 2.45, true)
    }
    places.forEach((_, i) => {
      const s = guideSpot(i),
        distance = d2(s.x, s.z)
      positionTag(
        labels[i],
        s.x,
        s.z,
        i === 6 ? (w < 500 ? 3.45 : 2.73) : i === 9 ? 4.9 : 2.23,
        !racing && !(i === 9 && distance < 4.5) && distance < (i === 6 ? 11 : 23) && distance > 1.44,
      )
    })
    const compass = document.querySelector<HTMLElement>('#race-pointer')!
    if (racing) {
      const [a, b] = starRoute[step]
      const dir = Math.atan2(a - x, z - b) - (renderer ? yaw : 0)
      compass.style.rotate = dir + 'rad'
    }
  }
  const reduceMotion = matchMedia('(prefers-reduced-motion:reduce)').matches
  let before = 0,
    lag = 0,
    lastDraw = 0,
    lastPose = ''
  let scheduled = 0,
    tick = 0,
    wasStalled = false
  function frame(t: number) {
    tick = performance.now()
    const gap = t - before
    if (hooks.active() && !document.hidden) {
      if (gap >= 30) {
        if (renderer && gap > 88 && gap < 500 && ++lag === 14) {
          downscale = true
          renderer.shadowMap.enabled = false
          resize()
        }
        const dt = Math.min(0.095, gap * 0.001)
        time += dt
        before = t
        simulate(dt)
        const pose = [
          x,
          z,
          height,
          yaw,
          pitch,
          w,
          h,
          first,
          day,
          racing,
          step,
          hooks.get().worn.join(''),
          hooks.get().picked.length,
          moving,
          adopted,
          catWalking,
          lightCount,
          city?.mosaic.userData.version,
          hooks.get().wharf?.clears.join(),
          hooks.get().harbor?.log.count,
          hooks.get().daily?.buddy,
          hooks.get().daily?.run?.length,
          brickwork.instanceMatrix.version,
          overlook,
        ].join()
        if (
          catWalking ||
          pose !== lastPose ||
          (!reduceMotion && t - lastDraw >= (downscale ? 140 : 55)) ||
          racing ||
          renderer?.shadowMap.needsUpdate
        ) {
          animate()
          lastPose = pose
          lastDraw = t
        }
      }
    } else {
      if (keys.size || id !== -1 || drag !== -1) release()
      before = t
    }
    scheduled = requestAnimationFrame(frame)
  }
  // Some mobile browsers suspend the compositor while a visible canvas is idle.
  // Keep one loop. Allow a slow idle check, and resume quickly during input.
  window.setInterval(() => {
    if (document.hidden || !hooks.active()) return
    const missed = performance.now() - tick
    if (missed < (wasStalled ? 42 : 125)) {
      if (missed < 36) wasStalled = false
      return
    }
    if (
      !keys.size &&
      !to &&
      id === -1 &&
      drag === -1 &&
      !moving &&
      !racing &&
      height === 0 &&
      vy === 0 &&
      !catWalking &&
      missed < 340
    )
      return
    wasStalled = true
    cancelAnimationFrame(scheduled)
    frame(performance.now())
  }, 50)
  canvas.addEventListener('webglcontextrestored', () => {
    resize()
    update(true)
  })
  window.addEventListener('pagehide', () => {
    if (hooks.active()) write()
  })
  new ResizeObserver(resize).observe(canvas)
  resize()
  update(true)
  frame(performance.now())
  return { go, fly, jump, toggle, update, race, write, stop, flat: !renderer }
}
