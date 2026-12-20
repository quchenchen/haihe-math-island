// A painted, resolution-independent skyline. All artwork stays local.
export function skyline(canvas: HTMLCanvasElement, w: number, h: number, horizon: number) {
  const d = Math.min(1.75, window.devicePixelRatio || 1)
  canvas.width = w * d
  canvas.height = h * d
  const c = canvas.getContext('2d')!
  c.scale(d, d)
  const rand = seed(329)
  const rect = (x: number, y: number, b: number, l: number, col: string) => {
    c.fillStyle = col
    c.fillRect(x, y, b, l)
  }
  const stroke = (x: number, y: number, x2: number, y2: number, col: string, l: number) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    c.strokeStyle = col
    c.lineWidth = l
    c.stroke()
  }
  function circle(x: number, y: number, r: number, col: string, l = 0) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    if (l) {
      c.lineWidth = l
      c.strokeStyle = col
      c.stroke()
    } else {
      c.fillStyle = col
      c.fill()
    }
  }
  const grad = c.createLinearGradient(0, 0, 0, horizon)
  grad.addColorStop(0, '#6ecefc')
  grad.addColorStop(0.65, '#a0e7ff')
  grad.addColorStop(1, '#fff8cf')
  c.fillStyle = grad
  c.fillRect(0, 0, w, horizon + 1)
  const size = Math.min(w / 960, h / 560)
  const u = Math.min(horizon / 138, Math.max(w / 1200, 0.54))
  function cloud(x: number, y: number, s: number) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    const b = 'rgba(255,255,255,0.96)'
    for (const [a, l, r, t] of [
      [-82, 0, 134, 6],
      [-62, -6, 130, 7],
      [-52, -14, 112, 10],
      [-40, -22, 62, 12],
      [-30, -31, 34, 10],
      [-19, -36, 15, 6],
      [12, -18, 30, 8],
      [67, 8, 17, 3],
      [-101, 6, 10, 3],
    ])
      rect(a, l, r, t, b)
    rect(-58, 3, 110, 4, '#e0f8ff')
    rect(-60, -3, 36, 6, '#f4fdff')
    c.restore()
  }
  const compact = w / h < 0.86
  for (let i = 0; i < 7; i++) cloud((w * (i + 0.1)) / 6, horizon * (0.28 + rand() * 0.36), u * (0.47 + rand() * 0.86))
  for (let i = 0; i < 10; i++) cloud(w * rand(), horizon * (0.64 + rand() * 0.28), u * (0.28 + rand() * 0.41))
  // Two layers of hazy city blocks along the far bank.
  for (let j = 0; j < 2; j++) {
    for (let x = 0; x < w; ) {
      let b = (8 + rand() * 21) * u,
        t = (5 + rand() * (j ? 27 : 46)) * u
      if (rand() < 0.09) t *= 1.75
      let col = j ? '#9ddaea' : '#c4edfa'
      rect(x, horizon - t, b, t, col)
      rect(x + b * 0.7, horizon - t, b * 0.3, t, j ? '#95d3e5' : '#b4e5f5')
      if (rand() < 0.45) rect(x + b * 0.2, horizon - t - 4 * u, b * 0.62, 5 * u, col)
      for (let yy = horizon - t + 4 * u; yy < horizon; yy += 6 * u) {
        if (rand() < 0.68) rect(x + 1.5 * u, yy, b * 0.53, 1.6 * u, '#e7ffff73')
      }
      x += b + rand() * 7 * u
    }
  }
  function ferris(x: number, r: number) {
    const y = horizon - r * 1.24
    const cold = '#69bad4'
    for (let i = 0; i < 18; i++) {
      let a = (i * Math.PI) / 9
      const point = (b: number, rad: number) => [x + Math.cos(b) * rad, y + Math.sin(b) * rad]
      let [x1, y1] = point(a, r)
      let [x2, y2] = point(a + 0.65, r * 0.83)
      stroke(x, y, x1, y1, '#f4ffff', u * 1.3)
      stroke(x1, y1, x2, y2, '#ecffff', u * 1.1)
    }
    circle(x, y, r, cold, u * 4)
    circle(x, y, r, '#fffefa', u * 2.7)
    circle(x, y, r * 0.89, '#f6ffff', u * 2)
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9
      const px = x + r * Math.cos(a),
        py = y + r * Math.sin(a)
      rect(px - 3.2 * u, py - 2 * u, 6.4 * u, 5.8 * u, i % 3 ? '#4ca9cd' : '#ff9e7b')
      rect(px - 3 * u, py - 2.1 * u, 6 * u, 1.65 * u, '#ffffff')
    }
    for (let s of [-1, 1]) {
      stroke(x, y, x + s * r * 0.56, horizon, cold, 7 * u)
      stroke(x, y, x + s * r * 0.56, horizon, '#effdff', 4 * u)
    }
    circle(x, y, r * 0.1, '#6dc0db')
    circle(x, y, r * 0.065, 'white')
  }
  ferris(w * (compact ? 0.76 : 0.639), Math.min(47 * u, horizon * 0.323))
  // A pale steel through-arch bridge
  const bridgeX = w * (compact ? 0.27 : 0.275),
    length = Math.min(146 * u, w * 0.22)
  for (let n = -1; n <= 1; n++) {
    const center = bridgeX + n * length,
      foot = horizon - 8 * u,
      arch = (n ? 24 : 43) * u
    const z = (k: number) => foot - arch * (1 - k * k)
    for (let j = -12; j < 12; j++) {
      const a = j / 12,
        b = (j + 1) / 12,
        x = center + (a * length) / 2
      stroke(x, z(a), x + length / 24, z(b), '#67bacd', 5 * u)
      stroke(x, z(a) - 2 * u, x + length / 24, z(b) - 2 * u, '#f5ffff', 2 * u)
      if (j % 2 == 0) stroke(x, z(a), x, foot, '#6ebcce', u * 1.2)
    }
    rect(center - length / 2 - 5 * u, foot, 10 * u, 10 * u, '#68b9ca')
    rect(center - length / 2, foot - 1 * u, length, 4 * u, '#fffbed')
  }
  for (let i = 0; i < w / (6 * u); i++) {
    let x = rand() * w,
      b = (6 + rand() * 15) * u
    rect(x, horizon - rand() * 9 * u, b, 11 * u, rand() < 0.6 ? '#68c9ba' : '#91dcb7')
    if (rand() < 0.5) rect(x + b * 0.3, horizon - rand() * 15 * u, b * 0.4, 11 * u, '#82d5bd')
  }
  const sea = c.createLinearGradient(0, horizon, 0, h)
  for (const [stop, col] of [
    [0, '#70dfeb'],
    [0.16, '#3ad5e8'],
    [0.54, '#24bfdc'],
    [1, '#009ac9'],
  ] as const)
    sea.addColorStop(stop, col)
  c.fillStyle = sea
  c.fillRect(0, horizon, w, h - horizon)
  rect(0, horizon, w, 2 * u, '#dcffff')
  const v = Math.max(size, 0.62)
  for (let k = 0; k < Math.min(1050, Math.max(370, (w * h) / 1750)); k++) {
    const p = rand(),
      x = rand() * w,
      y = horizon + p * (h - horizon),
      l = (3 + rand() * 29) * v,
      a = (0.7 + rand() * 3.2) * v
    const col = rand() < 0.66 ? '#d4ffff' : '#027ebc'
    c.globalAlpha = (0.06 + rand() * 0.14) * (p < 0.12 ? 1.6 : 1)
    rect(x, y, l, a, col)
    if (rand() < 0.42) rect(x - l * 0.4, y + a, l * 0.7, a, col)
  }
  c.globalAlpha = 1
  for (let k = 0; k < (compact ? 10 : 26); k++) {
    let x = w * rand(),
      y = horizon + (h - horizon) * rand()
    rect(x, y, 13 * v, 2 * v, '#d4ffffb3')
    rect(x + 17 * v, y, 4 * v, 2 * v, '#dcffffcf')
    if (k % 4 == 0) rect(x + 6 * v, y - 4 * v, 2 * v, 10 * v, '#edffffdb')
  }
}
export function seed(x: number) {
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return x / 4294967296
  }
}
