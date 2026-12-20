// Low-power canvas renderer. Coordinates inside Harbor are measured in
// the same world units as the scene, with positive y pointing down.
type Point = { x: number; y: number }
const ink = '#173b55',
  ocean = '#107e9d',
  sky = '#8dddea',
  white = '#fffdf0'
const butter = '#ffebbb',
  gold = '#ffba27',
  red = '#f24b34',
  ruby = '#aa3531'
const leaf = '#5db943',
  pine = '#298754',
  limelight = '#a2dd58'
const shirts = [
  '#f4543a',
  '#139894',
  '#ffc127',
  '#427ce8',
  '#ee6192',
  '#42af76',
  '#7858db',
  '#ff882b',
  '#13abd1',
  '#d04455',
  '#78ac30',
  '#8c5ad0',
]
const hair = ['#462b24', '#292132', '#653629', '#292326', '#4b2930', '#714127']
const skins = ['#ffc290', '#f29e6b', '#ffcfaa', '#b8724e', '#f4ad79', '#ffd5a3']

class Harbor {
  constructor(private c: CanvasRenderingContext2D) {}

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.c.fillStyle = color
    this.c.fillRect(x, y, w, h)
  }
  disc(x: number, y: number, radius: number, color: string) {
    this.c.beginPath()
    this.c.arc(x, y, radius, 0, 2 * Math.PI)
    this.c.fillStyle = color
    this.c.fill()
  }
  // A square edge in sun and a darker return on the right suggest depth.
  block(x: number, y: number, w: number, h: number, face: string, shade: string, edge = 0.13) {
    this.rect(x, y, w, h, face)
    this.rect(x + w - edge, y, edge, h, shade)
    this.rect(x, y, w, Math.min(0.067, h * 0.28), '#ffffff4d')
  }
  window(x: number, y: number, w: number, h: number, warm = false) {
    this.rect(x - 0.052, y - 0.055, w + 0.104, h + 0.135, white)
    this.rect(x, y, w, h, ink)
    this.rect(x + 0.037, y + 0.044, w - 0.074, h - 0.087, warm ? gold : ocean)
    this.rect(x + 0.037, y + 0.044, w - 0.074, h * 0.4, warm ? '#fff4a8' : sky)
    this.rect(x + w * 0.45, y, w * 0.1, h, ink)
    this.rect(x, y + h * 0.41, w, 0.049, ink)
    this.rect(x - 0.097, y + h + 0.018, w + 0.194, 0.07, butter)
  }
  tree(x: number, y: number, s: number) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    this.rect(-0.43, -0.06, 1.18, 0.135, '#337a415d')
    this.block(-0.127, -1.09, 0.264, 1.09, '#98502c', '#633725', 0.076)
    this.block(-0.65, -1.84, 1.32, 1.15, pine, '#20755a', 0.19)
    this.block(-0.52, -2.12, 0.98, 0.65, leaf, pine, 0.2)
    this.block(-0.75, -1.61, 0.98, 0.66, leaf, '#36904c')
    this.block(-0.37, -2.26, 0.73, 0.31, limelight, leaf)
    this.rect(-0.49, -1.73, 0.37, 0.225, '#87da44')
    this.rect(0.31, -1.28, 0.21, 0.18, '#6dbe39')
    c.restore()
  }
  shrub(x: number, y: number, w: number) {
    this.block(x, y - 0.4, w, 0.4, pine, '#278064')
    this.block(x + 0.09, y - 0.56, w * 0.71, 0.39, leaf, pine)
    this.rect(x + 0.19, y - 0.63, w * 0.34, 0.16, limelight)
    this.rect(x + 0.19, y - 0.35, 0.114, 0.12, white)
    this.rect(x + w * 0.62, y - 0.43, 0.131, 0.134, gold)
    this.rect(x + w * 0.78, y - 0.27, 0.104, 0.106, '#ff7559')
  }
  lighthouse() {
    this.block(-1.12, -0.962, 2.24, 0.382, '#62768a', ink, 0.25)
    this.block(-1.03, -1.07, 2.08, 0.19, butter, '#e2b685')
    let y = -1.062
    for (const [i, h] of [0.64, 0.435, 0.523, 0.415, 0.351].entries()) {
      y -= h
      const w = 1.882 - 0.104 * i
      this.block(-w * 0.5, y, w, h + 0.008, i % 2 ? red : white, i % 2 ? ruby : '#e2cda0', 0.27)
      this.rect(-w * 0.5 + 0.107, y, 0.099, h, '#ffffff29')
    }
    this.block(-0.269, -1.819, 0.538, 0.753, ink, '#313849')
    this.rect(-0.19, -1.735, 0.379, 0.669, ocean)
    this.rect(-0.105, -1.666, 0.211, 0.182, gold)
    this.rect(-0.37, -1.887, 0.74, 0.115, ruby)
    this.rect(-0.108, -2.561, 0.216, 0.276, ink)
    this.rect(-0.063, -2.514, 0.126, 0.169, sky)
    this.rect(-1.065, -3.524, 2.13, 0.18, ink)
    this.rect(-1.128, -3.597, 2.256, 0.117, butter)
    this.block(-0.622, -4.244, 1.244, 0.68, ink, '#254059')
    this.rect(-0.525, -4.189, 1.05, 0.47, gold)
    this.rect(-0.418, -4.166, 0.63, 0.414, '#fff589')
    this.rect(-0.258, -4.121, 0.278, 0.326, '#ffffe4')
    for (const x of [-1.02, -0.709, -0.349, 0, 0.349, 0.709, 1.02]) this.rect(x - 0.026, -3.886, 0.052, 0.291, ink)
    this.rect(-1.075, -3.895, 2.15, 0.065, ink)
    this.rect(-0.796, -4.327, 1.592, 0.111, ruby)
    this.block(-0.716, -4.481, 1.432, 0.163, red, ruby, 0.279)
    this.block(-0.5, -4.647, 1, 0.17, red, ruby, 0.199)
    this.block(-0.274, -4.807, 0.548, 0.169, '#fe7352', ruby)
    this.rect(-0.062, -4.971, 0.124, 0.198, gold)
  }
  factory() {
    this.block(0.89, -4.42, 0.642, 2.344, '#c2583c', '#8d3528', 0.168)
    for (const y of [-4.412, -3.768, -3.244]) this.rect(0.882, y, 0.661, 0.154, butter)
    this.block(0.796, -4.603, 0.84, 0.212, ruby, '#7c3430')
    this.rect(0.807, -4.627, 0.814, 0.072, '#f68656')
    this.block(-2.241, -2.815, 4.482, 2.193, '#d5623d', '#9d3f32', 0.32)
    this.rect(-2.241, -0.813, 4.482, 0.215, '#724333')
    for (let k = 0; k < 5; k++) {
      this.rect(-2.215 + k * 1.023, -2.815, 0.116, 2.126, '#f9975d')
      this.rect(-2.218 + k * 1.023, -1.63, 0.125, 0.103, butter)
    }
    for (let bay = 0; bay < 2; bay++) {
      const x = -2.294 + bay * 2.086
      for (let level = 0; level < 4; level++) {
        const w = 2.15 - level * 0.432
        this.block(x + level * 0.216, -2.968 - level * 0.154, w, 0.19, '#e77641', '#a3362c')
        this.rect(x + level * 0.216, -2.97 - level * 0.154, w, 0.059, butter)
      }
      this.rect(x, -2.835, 2.156, 0.111, butter)
      this.rect(x + 0.903, -3.19, 0.335, 0.296, ink)
      this.rect(x + 0.968, -3.137, 0.205, 0.193, sky)
      for (let n = 0; n < 2; n++) {
        const position = x + 0.349 + n * 1.018
        this.window(position, -2.481, 0.524, 0.584, n === bay)
        this.window(position, -1.511, 0.524, 0.52)
      }
    }
    this.rect(-0.485, -1.66, 0.674, 1.057, ink)
    this.rect(-0.429, -1.486, 0.558, 0.863, '#14667f')
    this.rect(-0.52, -1.756, 0.754, 0.123, butter)
    for (let i = 0; i < 4; i++) this.rect(2.024, -2.524 + i * 0.426, 0.17, 0.109, '#bb6247')
  }
  clockhouse() {
    this.block(-2.042, -2.11, 4.084, 1.51, '#ffce84', '#d28856', 0.272)
    this.block(-2.16, -2.276, 4.32, 0.235, '#106882', ink, 0.31)
    this.block(-1.976, -2.479, 3.952, 0.216, '#2b91aa', '#1a617e', 0.335)
    for (const x of [-1.698, 1.083]) {
      this.window(x, -1.758, 0.594, 0.756)
      this.rect(x - 0.136, -1.875, 0.863, 0.093, '#cd693e')
      for (let i = 0; i < 5; i++) this.rect(x - 0.122 + i * 0.171, -1.914, 0.17, 0.153, i % 2 ? white : red)
    }
    this.block(-0.827, -3.409, 1.654, 2.816, butter, '#d69b6b', 0.2)
    this.block(-0.912, -2.153, 1.824, 0.119, white, '#d1ad7f')
    this.rect(-0.36, -1.731, 0.72, 1.133, ink)
    this.rect(-0.272, -1.621, 0.546, 1.022, '#197f90')
    this.rect(-0.206, -1.537, 0.412, 0.306, sky)
    this.rect(-0.52, -1.824, 1.04, 0.124, '#d38150')
    this.disc(-0.065, -2.81, 0.579, ink)
    this.disc(-0.065, -2.81, 0.474, white)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      this.rect(-0.095 + 0.382 * Math.sin(a), -2.84 + 0.382 * Math.cos(a), 0.06, 0.06, ink)
    }
    this.rect(-0.105, -3.116, 0.078, 0.356, ink)
    this.rect(-0.097, -2.854, 0.322, 0.089, ink)
    this.disc(-0.065, -2.81, 0.072, red)
    this.block(-1.042, -3.581, 2.084, 0.185, ink, '#12324b')
    this.block(-0.951, -3.736, 1.902, 0.156, '#1e809e', '#124d71', 0.4)
    this.block(-0.724, -3.923, 1.448, 0.195, '#289bb5', '#16648b', 0.363)
    this.block(-0.508, -4.107, 1.016, 0.196, '#3bb4c5', ocean, 0.217)
    this.block(-0.259, -4.281, 0.518, 0.191, ink, '#135671')
    this.rect(-0.037, -4.963, 0.074, 0.707, ink)
    this.rect(0.037, -4.921, 0.54, 0.284, red)
    this.rect(0.566, -4.876, 0.237, 0.266, '#d53b2a')
    this.rect(0.107, -4.848, 0.123, 0.123, gold)
  }
  person(index: number, x: number, y: number, s: number) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    const skin = skins[index % 6],
      top = shirts[index % shirts.length],
      cap = hair[index % 6]
    this.rect(-0.206, -0.05, 0.45, 0.094, '#51432c33')
    for (const side of [-1, 1]) {
      this.rect(side * 0.089 - 0.054, -0.203, 0.108, 0.187, ink)
      this.rect(side * 0.089 - 0.059, -0.048, 0.118, 0.043, white)
      this.rect(side * 0.172 - 0.042, -0.414, 0.084, 0.174, skin)
    }
    this.rect(-0.208, -0.453, 0.416, 0.124, top)
    this.rect(-0.141, -0.422, 0.282, 0.234, top)
    this.rect(-0.057, -0.448, 0.114, 0.062, white)
    this.rect(-0.177, -0.773, 0.354, 0.304, skin)
    this.rect(-0.202, -0.846, 0.404, 0.144, cap)
    this.rect(-0.201, -0.719, 0.081, 0.108, cap)
    this.rect(0.155, -0.719, 0.046, 0.096, cap)
    this.rect(-0.104, -0.637, 0.056, 0.071, '#2c2330')
    this.rect(0.048, -0.637, 0.056, 0.071, '#2c2330')
    if (index % 3 === 0) {
      this.rect(-0.148, -0.891, 0.296, 0.098, gold)
      this.rect(-0.222, -0.802, 0.439, 0.079, top)
    } else if (index % 3 === 1) {
      this.rect(-0.237, -0.832, 0.101, 0.163, cap)
      this.rect(0.136, -0.832, 0.101, 0.163, cap)
      this.rect(0.108, -0.842, 0.076, 0.086, gold)
    }
    c.restore()
  }
  island(id: number, remaining: number) {
    // The quay has room for two rows of ten, keeping every head visible.
    this.rect(-3.703, 1.213, 7.4, 0.25, '#006e963d')
    this.rect(-3.32, 1.46, 6.215, 0.087, '#cefaff9f')
    this.rect(-4.4, -0.758, 8.8, 1.504, '#588899')
    this.rect(-4.031, 0.46, 8.062, 0.636, '#63777a')
    this.rect(-3.732, 0.897, 7.464, 0.36, '#475e64')
    this.rect(-4.4, -0.91, 8.8, 1.423, pine)
    this.rect(-4.03, -1.29, 8.06, 1.839, leaf)
    this.rect(-3.629, -1.502, 7.258, 1.944, '#91d54f')
    this.rect(-4.32, -0.914, 8.64, 0.91, '#a0df6b')
    this.rect(-3.64, -0.273, 7.28, 1.44, '#925833')
    this.rect(-3.78, -0.187, 7.56, 1.03, '#ffd594')
    for (let j = 0; j < 18; j++) {
      this.rect(-3.76 + j * 0.418, -0.165, 0.391, 0.986, j % 3 ? '#f4b971' : '#f9c783')
      this.rect(-3.63 + j * 0.408, 0.866, 0.393, 0.197, j % 2 ? '#ba7344' : '#cd8048')
    }
    for (const side of [-1, 1]) {
      this.tree(side * 3.391, -0.531, side > 0 ? 1.01 : 0.825)
      this.tree(side * 2.717, -0.702, side > 0 ? 0.716 : 1.072)
      this.shrub(side * 3.427 - 0.53, -0.104, 1.079)
      this.block(side * 3.466 - 0.113, 0.387, 0.226, 0.903, '#8d542d', '#603d27', 0.075)
      this.rect(side * 3.466 - 0.154, 0.322, 0.308, 0.165, butter)
    }
    if (id === 0) this.lighthouse()
    else if (id === 1) this.factory()
    else this.clockhouse()
    for (const side of [-1, 1]) this.shrub(side * (id === 0 ? 1.612 : 2.353) - 0.471, -0.191, 0.947)
    this.rect(-0.991, 0.993, 1.982, 0.497, '#a56739')
    for (let i = 0; i < 3; i++) this.rect(-1.073, 0.946 + i * 0.137, 2.146, 0.112, '#efb36a')
    for (const side of [-1, 1]) this.block(side * 0.968 - 0.119, 1.097, 0.238, 0.437, '#995c34', '#663b20', 0.074)
    for (let i = 0; i < remaining; i++) {
      const cols = Math.min(10, remaining)
      const back = i < 10
      const n = back ? cols : remaining - cols
      this.person(i + id * 3, ((i % 10) - (n - 1) / 2) * 0.629, back ? 0.061 : 0.798, 0.841)
    }
  }
  ferry(count: number) {
    this.rect(-2.523, -0.021, 4.96, 0.111, '#11699157')
    this.rect(-2.394, 0.071, 1.34, 0.051, '#c8f4ff')
    this.rect(1.762, 0.048, 0.752, 0.062, white)
    this.rect(-2.627, -0.853, 4.667, 0.507, '#ffc66c')
    this.rect(-2.46, -1.126, 2.969, 0.066, ink)
    for (const x of [-2.42, -1.54, -0.66, 0.221]) this.rect(x, -1.111, 0.062, 0.522, ink)
    for (let i = count - 1; i >= 0; i--) {
      const row = Math.floor(i / 4)
      this.person(i, -2.062 + (i % 4) * 0.622, -0.707 - 0.306 * row, 0.66)
    }
    this.rect(0.384, -2.284, 0.386, 0.637, ink)
    this.rect(0.424, -2.227, 0.306, 0.421, red)
    this.rect(0.424, -2.098, 0.306, 0.082, white)
    this.rect(1.357, -2.781, 0.059, 1.013, ink)
    this.rect(0.773, -2.752, 0.586, 0.29, red)
    this.rect(0.55, -2.69, 0.236, 0.27, ruby)
    this.rect(1.132, -2.686, 0.118, 0.127, butter)
    this.block(0.147, -1.712, 1.966, 1.017, white, butter, 0.207)
    this.block(0.034, -1.907, 2.171, 0.267, gold, '#ee891d', 0.299)
    this.rect(-0.046, -1.711, 2.328, 0.113, '#ef7c21')
    for (let i = 0; i < 3; i++) {
      this.rect(0.267 + i * 0.592, -1.524, 0.494, 0.476, ink)
      this.rect(0.322 + i * 0.592, -1.472, 0.386, 0.359, ocean)
      this.rect(0.322 + i * 0.592, -1.472, 0.198, 0.089, sky)
    }
    this.rect(0.239, -0.975, 1.686, 0.071, sky)
    this.rect(-2.57, -0.78, 5.12, 0.425, white)
    this.rect(-2.345, -0.37, 4.721, 0.226, butter)
    this.rect(-2.15, -0.193, 4.367, 0.191, ink)
    this.rect(-2.75, -0.804, 5.5, 0.193, gold)
    this.rect(-2.632, -0.612, 5.264, 0.064, '#ea8020')
    this.rect(-2.35, -0.254, 4.708, 0.097, ocean)
    for (const x of [-1.965, -0.884, -0.525, -0.166, 0.193, 0.552, 1.615]) {
      this.rect(x, -0.492, 0.217, 0.163, ink)
      this.rect(x + 0.041, -0.463, 0.121, 0.08, sky)
    }
    for (const x of [-1.334, 1.196]) {
      this.disc(x, -0.473, 0.288, red)
      this.rect(x - 0.059, -0.758, 0.118, 0.565, white)
      this.rect(x - 0.283, -0.536, 0.566, 0.125, white)
      this.disc(x, -0.473, 0.149, ink)
      this.disc(x, -0.473, 0.113, butter)
    }
  }
}

// Four small local sprites per active canvas. The boat can bob and travel
// without repainting hundreds of windows, passengers and bricks every frame.
type Sprite = { canvas: HTMLCanvasElement; passengers: number; scale: number }
const cache = new WeakMap<CanvasRenderingContext2D, Sprite[]>()

export function flatMap(
  c: CanvasRenderingContext2D,
  px: number,
  docks: Point[],
  boat: Point,
  remaining: number[],
  count: number,
): void {
  if (px <= 0) return
  const sprites = cache.get(c) || []
  cache.set(c, sprites)
  const dpr = typeof c.getTransform === 'function' ? Math.abs(c.getTransform().a) || 1 : 1
  const scale = Math.max(1, Math.min(px * dpr, 112))
  function draw(point: Point, slot: number, passengers: number) {
    const vessel = slot === 3
    const left = vessel ? 2.85 : 4.5,
      top = vessel ? 2.9 : 5.08
    const render = (ctx: CanvasRenderingContext2D) => {
      const art = new Harbor(ctx)
      if (vessel) art.ferry(passengers)
      else art.island(slot, passengers)
    }
    let sprite = sprites[slot]
    if (!sprite || sprite.passengers !== passengers || sprite.scale !== scale) {
      const surface = sprite?.canvas || c.canvas.ownerDocument?.createElement('canvas')
      const ctx = surface?.getContext('2d')
      if (!ctx) {
        c.save()
        c.translate(point.x, point.y)
        c.scale(px, px)
        render(c)
        c.restore()
        return
      }
      const width = Math.ceil(left * 2 * scale)
      const height = Math.ceil((top + (vessel ? 0.24 : 1.66)) * scale)
      if (surface.width !== width || surface.height !== height) {
        surface.width = width
        surface.height = height
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, width, height)
      }
      ctx.setTransform(scale, 0, 0, scale, left * scale, top * scale)
      render(ctx)
      sprite = sprites[slot] = { canvas: surface, scale, passengers }
    }
    const source = sprite.canvas
    // Align the cached pixels to the device grid to keep tiny faces crisp.
    const dx = Math.round((point.x - left * px) * dpr) / dpr,
      dy = Math.round((point.y - top * px) * dpr) / dpr
    c.drawImage(source, dx, dy, (source.width * px) / scale, (source.height * px) / scale)
  }
  docks.forEach((point, index) => draw(point, index, remaining[index] || 0))
  draw(boat, 3, Math.max(0, Math.min(Math.trunc(count), 12)))
}

/** A true top view. The exposed bands below each tile preserve the color
 * order of the stack; a contrast badge gives its height without color cues. */
export function flatBuild(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  blocks: number[][],
  colors: string[],
  selected: number,
): void {
  if (cell <= 0) return
  c.save()
  c.translate(x - 3.5 * cell, y - 3.5 * cell)
  c.scale(cell, cell)
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  rect(-0.154, -0.107, 7.308, 7.424, '#265c6d')
  rect(-0.154, -0.165, 7.308, 7.32, '#a26b3c')
  rect(-0.104, -0.118, 7.208, 7.207, '#ffdd94')
  rect(-0.039, -0.04, 7.078, 7.08, '#588e76')
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  // Use a normal pixel font even when a browser clamps sub-pixel font sizes.
  c.font = 'bold 24px system-ui, sans-serif'
  for (let i = 0; i < 49; i++) {
    const col = i % 7,
      row = Math.floor(i / 7)
    const stack = blocks[i] || []
    const h = stack.length
    c.save()
    c.translate(col, row)
    rect(0.016, 0.016, 0.968, 0.968, (col + row) % 2 ? '#98d576' : '#b2e588')
    rect(0.03, 0.036, 0.936, 0.052, '#ffffff3f')
    if (h) {
      const size = 0.966
      const depth = h * 0.047
      rect(0.017, 0.016, size, size, colors[stack[h - 1]])
      rect(0.017, 0.018, size, 0.068, '#ffffff5c')
      rect(0.018, 0.072, 0.055, 0.856 - depth, '#ffffff43')
      rect(0.902, 0.083, 0.081, 0.9 - depth, '#0f2d4038')
      for (let k = 0; k < h; k++) rect(0.018, 0.982 - (k + 1) * 0.047, 0.966, 0.048, colors[stack[k]])
      rect(0.017, 0.982 - depth, size, depth, '#0f243d4d')
      const midY = 0.51 - depth * 0.5
      c.beginPath()
      c.arc(0.494, midY, 0.261, 0, 2 * Math.PI)
      c.fillStyle = '#103953e6'
      c.fill()
      c.save()
      c.translate(0.494, midY + 0.018)
      c.scale(0.016, 0.016)
      c.fillStyle = white
      c.fillText(String(h), 0, 0)
      c.restore()
    } else {
      rect(0.439, 0.436, 0.122, 0.119, '#4c936546')
    }
    c.restore()
  }
  if (Number.isInteger(selected) && selected >= 0 && selected < 49) {
    const xx = selected % 7,
      yy = Math.floor(selected / 7)
    c.strokeStyle = ink
    c.lineWidth = 0.136
    c.strokeRect(xx + 0.064, yy + 0.064, 0.872, 0.872)
    c.strokeStyle = '#fff66e'
    c.lineWidth = 0.074
    c.strokeRect(xx + 0.064, yy + 0.064, 0.872, 0.872)
  }
  c.restore()
}
