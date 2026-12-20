import { choices, numberField, rng, type Job, type Maker } from './types.ts'

export const lightGroups = ['角的分类', '量角器', '画角', '钟面转角', '拼角与求角']

// Small SVG instruments, shared with the field survey. Only descendants of
// the current task own listeners. Moving the pointer never rebuilds the form.
const rad = Math.PI / 180
const navy = '#164862',
  teal = '#057b81',
  coral = '#d64e2c'
export const line = (x: number, y: number, a: number, b: number, color = navy, width = 3) =>
  `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`
export const dot = (x: number, y: number, r: number, fill: string, stroke = 'none') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
export const word = (x: number, y: number, label: string, size = 15, color = navy) =>
  `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="750" fill="${color}">${label}</text>`
const point = (x: number, y: number, r: number, angle: number): [number, number] => [
  x + r * Math.cos(angle * rad),
  y - r * Math.sin(angle * rad),
]
function ray(x: number, y: number, r: number, a: number, col: string, w = 3) {
  return line(x, y, ...point(x, y, r, a), col, w)
}
function sector(x: number, y: number, r: number, start: number, span: number, fill: string, edge = 'none') {
  if (span === 360) return dot(x, y, r, fill, edge)
  return `<path d="M${x},${y} L${point(x, y, r, start)} A${r},${r} 0 ${span > 180 ? 1 : 0} 0 ${point(x, y, r, start + span)} Z" fill="${fill}" stroke="${edge}" stroke-width="1.7"/>`
}
export function board(
  host: HTMLElement,
  w: number,
  h: number,
  label: string,
  touch?: (x: number, y: number) => void,
) {
  const root = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  root.setAttribute('class', 'geo-board' + (touch ? ' geo-touch' : ''))
  root.setAttribute('viewBox', `0 0 ${w} ${h}`)
  root.setAttribute('aria-label', label)
  root.setAttribute('role', 'img')
  if (touch) {
    const update = (e: PointerEvent) => {
      const matrix = root.getScreenCTM()
      if (!matrix) return
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      touch(p.x, p.y)
    }
    root.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return
      root.setPointerCapture(e.pointerId)
      update(e)
    }
    root.onpointermove = (e) => {
      if (root.hasPointerCapture(e.pointerId)) update(e)
    }
  }
  host.append(root)
  return (svg: string) => {
    root.innerHTML = svg
  }
}
export function controls(host: HTMLElement, labels: string[], fn: (i: number) => void, title = '调整') {
  const wrap = document.createElement('div')
  wrap.className = 'geo-controls'
  wrap.setAttribute('role', 'group')
  wrap.setAttribute('aria-label', title)
  const buttons = labels.map((label, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.onclick = () => fn(i)
    wrap.append(b)
    return b
  })
  host.append(wrap)
  return (i: number) => buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
}
export function numberCheck(host: HTMLElement, label: string, answer: number, unit: string, retry: string) {
  const get = numberField(host, label, unit)
  return (): true | string => (!Number.isFinite(get()) ? '先填一个整数。' : get() === answer ? true : retry)
}
function choose(host: HTMLElement, options: string[], key: number, retry: string) {
  const get = choices(host, options)
  return (): true | string => (get() < 0 ? '先选一个答案。' : get() === key ? true : retry)
}
export function angleName(degrees: number) {
  if (degrees === 360) return '周角'
  if (degrees === 180) return '平角'
  if (degrees > 0 && degrees < 90) return '锐角'
  if (degrees === 90) return '直角'
  return degrees > 90 && degrees < 180 ? '钝角' : ''
}
const angleTypes = ['锐角', '直角', '钝角', '平角', '周角']
function fan(cx: number, cy: number, r: number, span: number, heading = 0) {
  const rr = Math.min(r * 0.58, 49)
  let a = sector(cx, cy, rr, heading, span, '#ffdf8c', '#dd913b')
  a += ray(cx, cy, r, heading, teal, 4.5)
  if (span === 360) {
    a += `<path d="M${cx + rr - 7},${cy + 10} l7,-12 6,12" fill="${coral}"/>`
  } else a += ray(cx, cy, r, heading + span, coral, 4.5)
  if (span === 90)
    a += `<path d="M${point(cx, cy, 13, heading)} L${point(cx, cy, 13 * Math.SQRT2, heading + 45)} L${point(cx, cy, 13, heading + 90)}" fill="none" stroke="${navy}" stroke-width="2.4"/>`
  return a + dot(cx, cy, 5.6, navy) + dot(cx, cy, 2.5, white)
}
const white = '#fffdf4'
type Roll = ReturnType<typeof rng>
// Successive visits take a different step through each finite set of
// measurements. Prime strides cycle through all values before repeating.
export function shapeRoll(seed: number, salt: number): Roll {
  const first = rng(0x9e3779b1 + salt)
  const primes = [7, 11, 17, 5, 13, 19]
  let calls = 0
  return (min, max) => {
    const range = max - min + 1
    let stride = primes[calls++ % primes.length]
    if (range % stride === 0) stride = range % 5 === 0 ? 1 : 5
    return min + ((first(min, max) - min + (seed - 1) * stride) % range)
  }
}
function classification(stage: number, roll: Roll): Job {
  if (stage === 0) {
    const a = [35, 60, 90, 120, 145, 180, 360][roll(0, 6)]
    const category = angleName(a)
    return {
      title: '给探照灯分组',
      prompt: '看黄色光束扫过的角。它是哪一类角？',
      hints: ['看两条边张开的大小，可以用书角比一比。', '一条直线上的两条反向射线形成平角。转整整一圈形成周角。'],
      why: `这束光扫过 ${a}°，是${category}。${a === 360 ? '它回到原来的方向。' : a === 180 ? '两条边正好反向。' : a === 90 ? '它正好与书角重合。' : a < 90 ? '它比直角小。' : '它比直角大，比平角小。'}`,
      mount(host) {
        board(host, 340, 146, '用两条光线和金色扇形表示的角')(fan(170, a === 360 ? 73 : 122, 100, a))
        return choose(
          host,
          angleTypes,
          angleTypes.indexOf(category),
          '把光束与直角、平角比一比，再看有没有扫满一圈。',
        )
      },
    }
  }
  if (stage === 1) {
    const a = [32, 45, 55][roll(0, 2)],
      b = a + [0, 10, 20, 30][roll(0, 3)]
    const key = a > b ? 0 : a === b ? 1 : 2
    return {
      title: '长灯臂的误会',
      prompt: '小津说“灯臂越长，角就越大”。只比较两盏灯张开的角，哪种说法对？',
      hints: ['想象把两个角的顶点和下面那条边对齐。', '另一条边转得更远，角才更大。把边延长并不改变角。'],
      why: `甲张开 ${a}°，乙张开 ${b}°，${['甲的角更大', '两个角相等', '乙的角更大'][key]}。角的大小与边的长短无关。`,
      mount(host) {
        board(
          host,
          340,
          145,
          '左图甲的灯臂较长，右图乙的灯臂较短',
        )(fan(22, 108, 112, a) + fan(206, 108, 74, b) + word(78, 129, '甲') + word(246, 129, '乙'))
        return choose(
          host,
          ['甲角更大', '一样大', '乙角更大'],
          key,
          '只看灯臂张开的程度，别比较灯臂的长度或涂色面积。',
        )
      },
    }
  }
  const gap = [9, 12, 18, 24, 28, 35][roll(0, 5)]
  const times = roll(2, 3),
    a = (90 - gap) * times
  const answer = a > 180 ? '大于平角' : angleName(a)
  const options = ['锐角', '直角', '钝角', '平角', '大于平角']
  return {
    title: '接力扫桥面',
    prompt: `一盏灯每次顺着同一方向转过一个比直角小 ${gap}° 的角。连转 ${times} 次，共转过几度？和哪种角相符？`,
    hints: ['先求一次转过的角。直角是 90°。', '把每次转的度数乘次数，再与 90°、180° 比。'],
    why: `每次 90° − ${gap}° ＝ ${90 - gap}°，合计 ${90 - gap}° × ${times} ＝ ${a}°，${a > 180 ? '大于平角' : '是' + answer}。`,
    mount(host) {
      board(
        host,
        340,
        102,
        '每次旋转相同的角',
      )(
        Array.from({ length: times }, (_, i) => {
          const x = ((i + 0.5) * 340) / times - 33
          return fan(x, 84, 62, 90 - gap) + word(x - 1, 12, `第 ${i + 1} 次`, 13)
        }).join(''),
      )
      const check = numberCheck(host, '共转过', a, '°', '先用直角减去少的部分，再乘转动次数。')
      const pick = choose(host, options, options.indexOf(answer), '把总度数和 90°、180° 分别比一比。')
      return () => {
        const result = check()
        return result === true ? pick() : result
      }
    },
  }
}

const cx = 180,
  cy = 178
function scaleFace() {
  let text =
    '<path d="M14 178 A166 166 0 0 1 346 178 L346 190 H14Z" fill="#ffffff" stroke="#80b8bb" stroke-width="2"/>'
  text += sector(cx, cy, 106, 0, 180, '#e8f6f3')
  text += line(14, cy, 346, cy, '#88a9b6', 1.25)
  for (let d = 0; d <= 180; d++) {
    const major = d % 10 === 0
    const tick = major ? 17 : d % 5 === 0 ? 11 : 5
    text += line(
      ...point(cx, cy, 164 - tick, d),
      ...point(cx, cy, 164, d),
      major ? navy : '#51788b',
      major ? 1.6 : 0.85,
    )
    if (major)
      for (const radius of [135, 112]) {
        const [x, y] = point(cx, cy, radius, d)
        text += `<g transform="translate(${x} ${y}) rotate(${90 - d})">${word(0, 0, String(radius === 135 ? 180 - d : d), radius === 135 ? 12.5 : 12, radius === 135 ? navy : teal)}</g>`
      }
  }
  return text
}
const dialFace = scaleFace()
function dial(host: HTMLElement, base: number, initial: number, editable = false) {
  let other = initial
  const draw = board(
    host,
    360,
    203,
    editable ? '量角器，点刻度或用下方按钮移动橙色光线' : '量角器和两条光线，外圈左起，内圈右起',
    editable
      ? (x, y) => {
          if (Math.hypot(x - cx, y - cy) < 26) return
          set(Math.round(Math.atan2(Math.max(0, cy - y), x - cx) / rad))
        }
      : undefined,
  )
  function set(value: number) {
    other = Math.max(0, Math.min(180, value))
    const a = Math.min(base, other),
      b = Math.max(base, other)
    let rays = sector(cx, cy, 74, a, b - a, '#ffe5a1', '#e9ad47')
    for (const [d, col] of [
      [base, navy],
      [other, coral],
    ] as const) {
      rays += ray(cx, cy, 102, d, col, 3.7) + line(...point(cx, cy, 102, d), ...point(cx, cy, 168, d), col, 1.35)
      // The two numbered rings sit above the thin extensions of the rays.
      for (const radius of [135, 112])
        if (d % 10 === 0) {
          const [x, y] = point(cx, cy, radius, d)
          rays += `<g transform="translate(${x} ${y}) rotate(${90 - d})"><rect x="-11.2" y="-7" width="22.4" height="14" rx="3" fill="${white}"/>${word(0, 0, String(radius === 135 ? 180 - d : d), 12, col)}</g>`
        }
    }
    if (editable) rays += dot(...point(cx, cy, 87, other), 8, coral, white)
    rays += dot(cx, cy, 6, navy) + dot(cx, cy, 2.2, white)
    draw(dialFace + rays)
  }
  set(initial)
  if (editable)
    controls(
      host,
      ['左移 10°', '左移 1°', '右移 1°', '右移 10°'],
      (i) => set(other + [10, 1, -1, -10][i]),
      '移动橙色光线',
    )
  return () => Math.abs(base - other)
}
function measure(stage: number, roll: Roll): Job {
  let start = 0,
    end = roll(5, 30) * 5
  if (end === 90) end = 95
  if (stage === 1) start = 180
  if (stage === 2) {
    start = roll(3, 10) * 5
    end = roll(20, 32) * 5
  }
  const span = Math.abs(start - end)
  const circle = start === 180 ? '外圈' : '内圈'
  return {
    title: ['读出桥灯的角', '修正反读的刻度', '两边都没对零'][stage],
    prompt:
      stage === 0
        ? '深蓝边朝右。选出从 0 开始的那圈刻度，再量出两条光线的夹角。'
        : stage === 1
          ? `小津从右边的 0 开始读，记成 ${end}°。深蓝边其实朝左。应读哪一圈？请改正度数。`
          : '两条光线都没对着 0。请用同一圈刻度，算出它们夹角的度数。',
    hints: [
      stage === 2 ? '分别读出两条光线所对的内圈刻度。' : '从深蓝边找 0，顺着这一圈读到橙色边。',
      stage === 2
        ? '同一圈上，用大刻度减小刻度。'
        : '看张口比直角大还是小，再检查读数。两圈同一位置的读数相加是 180°。',
    ],
    why:
      stage === 2
        ? `内圈读作 ${start}° 和 ${end}°，两边相差 ${end}° − ${start}° ＝ ${span}°。`
        : `${start === 180 ? '左' : '右'}边的 0 在${circle}。沿这圈数到橙色边是 ${span}°，也符合${angleName(span)}的大小。`,
    mount(host) {
      dial(host, start, end)
      const ring =
        stage === 2
          ? null
          : choose(host, ['内圈', '外圈'], start === 180 ? 1 : 0, '找深蓝边旁的 0。这个 0 离圆心较近，还是较远？')
      const check = numberCheck(
        host,
        '夹角',
        span,
        '°',
        stage === 2 ? '请把两条边的同圈读数相减。' : '检查橙色边上的刻度，长刻度之间还有 10 个小格。',
      )
      return () => {
        const read = ring?.() ?? true
        return read === true ? check() : read
      }
    },
  }
}
function drawAngle(stage: number, roll: Roll): Job {
  const target = stage === 0 ? roll(6, 16) * 5 : stage === 1 ? roll(20, 32) * 5 : roll(43, 78)
  const base = stage === 1 ? 180 : 0
  const init = stage === 0 ? 25 : stage === 1 ? target : 110
  return {
    title: ['把灯照到右岸', '调转读数方向', '给航道留出口'][stage],
    prompt:
      (stage === 0
        ? `深蓝边朝右，画一个 ${target}° 的角。`
        : stage === 1
          ? `灯工读反了，画成 ${180 - target}°。深蓝边朝左，把这个角修成 ${target}°。`
          : `两束光拼成平角，左边的角是 ${180 - target}°。画出右边的角。`) +
      '点或拖动量角器上的橙色边，按钮可以微调。',
    hints: [
      stage === 2 ? '先用 180° 减去左边已知角的度数。' : '顶点对准圆心，从深蓝边旁边的 0 开始数。',
      `从${base === 0 ? '右边的内圈' : '左边的外圈'}开始，每两个相邻长刻度相差 10°，每小格是 1°。`,
    ],
    why:
      (stage === 2 ? `右边角是 180° − ${180 - target}° ＝ ${target}°。` : '') +
      `从${base === 0 ? '内' : '外'}圈的 0 开始，橙色边经过 ${target}° 刻度，画好的是${angleName(target)}。`,
    mount(host) {
      const value = dial(host, base, init, true)
      return () =>
        value() === target
          ? true
          : value() === 180 - target
            ? '对到了另一圈的刻度。从深蓝边对应的 0 再数一次。'
            : value() < target
              ? '还要再张开一点。可用 1° 按钮微调。'
              : '张开得太多，试着让两条边靠近一点。'
    },
  }
}

export function clockAngle(hour: number) {
  const arc = (hour % 12) * 30
  return Math.min(arc, 360 - arc)
}
function clock(host: HTMLElement, from: number, editable: boolean, hour?: number) {
  let minute = from
  const draw = board(
    host,
    312,
    183,
    editable ? '钟面，点表盘或用按钮转动分针' : '钟面，短针表示小时，长针表示分钟',
    editable
      ? (x, y) => {
          if (Math.hypot(x - 156, y - 91) < 15) return
          set(Math.round(Math.atan2(x - 156, 91 - y) / rad / 6))
        }
      : undefined,
  )
  function set(value: number) {
    minute = (value + 60) % 60
    let shape = dot(156, 91, 87, navy) + dot(156, 91, 81, white)
    if (hour !== undefined) {
      shape += sector(156, 91, 36, hour > 6 ? 90 : 90 - hour * 30, clockAngle(hour), '#ffe29b')
    } else {
      shape += sector(156, 91, 50, 90 - minute * 6, ((minute + 60 - from) % 60) * 6, '#c0ece4')
      shape += ray(156, 91, 73, 90 - from * 6, '#639a9f', 3)
      shape += word(31, 73, '起点', 14, teal) + word(31, 97, String(from) + ' 分', 15, navy)
    }
    let numbers = ''
    for (let j = 1; j <= 60; j++) {
      const degree = 90 - j * 6
      shape += line(...point(156, 91, j % 5 ? 75 : 70, degree), ...point(156, 91, 78, degree), navy, j % 5 ? 1 : 2.4)
      if (j % 5 === 0) numbers += word(...point(156, 91, 60, degree), String(j / 5), 13)
    }
    if (hour !== undefined) shape += ray(156, 91, 43, 90 - hour * 30, navy, 6)
    shape += ray(156, 91, 68, 90 - minute * 6, coral, 3.5) + dot(156, 91, 5, navy)
    if (editable) shape += dot(...point(156, 91, 48, 90 - minute * 6), 6.5, coral, white)
    draw(shape + '<g style="paint-order:stroke;stroke:#fffdf4;stroke-width:3px">' + numbers + '</g>')
  }
  set(from)
  if (editable)
    controls(host, ['退 5 分', '退 1 分', '进 1 分', '进 5 分'], (i) => set(minute + [-5, -1, 1, 5][i]), '转动分针')
  return () => minute
}
function clockJob(stage: number, roll: Roll): Job {
  const hour = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11][roll(0, 9)]
  const arc = clockAngle(hour)
  if (stage === 0)
    return {
      title: '整点开闸',
      prompt: '这是开闸时刻。时针和分针形成的较小角是多少度？若两边正好反向，就填平角的度数。',
      hints: ['一整圈有 12 个大格，360° 平均分给它们。', '从短针走到长针，挑大格数较少的一边。'],
      why: `${hour} 时整，两针相隔 ${arc / 30} 个大格。每格 360° ÷ 12 ＝ 30°，合计 ${arc}°。`,
      mount(host) {
        clock(host, 0, false, hour)
        return numberCheck(host, '两针夹角', arc, '°', '只数两针之间较短的那段弧。每个大格对应 30°。')
      },
    }
  const from = stage === 1 ? roll(9, 11) * 5 : roll(0, 11) * 5
  const duration = stage === 1 ? roll(4, 6) * 5 : roll(12, 49)
  const to = (from + duration) % 60
  const angle = duration * 6
  const title = stage === 1 ? '分针跨过 12' : '按转角调分针'
  return {
    title,
    prompt:
      stage === 1
        ? `分针从 ${from} 分顺时针走到下一小时的 ${to} 分。小津把两个数直接相减了。把橙色分针拨到终点，再填实际转角。`
        : `分针从 ${from} 分起顺时针转 ${angle}°。点表盘把橙色分针拨到终点，再填经过的分钟数。`,
    hints: [
      '一圈有 60 个小格，分针每走 1 分钟转 6°。',
      stage === 1
        ? '先算走到整点用了几分，再加上整点后走的时间。'
        : '用转过的度数除以 6，求出走了几格。经过 60 分就从 0 接着数。',
    ],
    why: `经过 ${duration} 分钟，分针转过 ${duration} × 6° ＝ ${angle}°。${from} ＋ ${duration}${from + duration >= 60 ? ' − 60' : ''} ＝ ${to}，分针停在 ${to} 分处。`,
    mount(host) {
      const value = clock(host, from, true)
      const check = numberCheck(
        host,
        stage === 1 ? '顺时针转过' : '经过',
        stage === 1 ? angle : duration,
        stage === 1 ? '°' : '分钟',
        stage === 1 ? '按顺时针数经过了几格，再乘 6°。' : '经过时间和终点读数不同。分针每分钟转 6°。',
      )
      return () => (value() === to ? check() : '分针还没有拨到终点，12 对应 0 分，每个大格是 5 分。')
    },
  }
}

export function combineAngles(first: number, second: number, subtract: boolean) {
  return subtract ? Math.abs(first - second) : first + second
}
function angles(stage: number, roll: Roll): Job {
  if (stage === 0) {
    const target = [15, 75, 105, 120, 135, 150][roll(0, 5)]
    const first = [30, 60, 90],
      second = [45, 90]
    const solutions = first.flatMap((a) =>
      second.flatMap((b) =>
        [false, true].filter((sub) => combineAngles(a, b, sub) === target).map((sub) => [a, b, +sub]),
      ),
    )
    const [a, b, op] = solutions[0]
    return {
      title: '两把三角尺',
      prompt: `从两把三角尺上各选一个角，用相加或大角减小角，拼出 ${target}°。`,
      hints: ['第一把尺有 30°、60°、90°，第二把尺有 45°、90°。', '若目标小于 30°，试试相减。大于 90° 的角要用相加。'],
      why: `一种拼法是 ${op ? Math.max(a, b) : a}° ${op ? '−' : '＋'} ${op ? Math.min(a, b) : b}° ＝ ${target}°。两把尺各贡献一个角。`,
      mount(host) {
        const pick = [-1, -1, -1]
        const selectors: ((i: number) => void)[] = []
        const vertices: [number, number][] = [
          [20, 98],
          [160, 98],
          [160, 17.17],
          [231, 98],
          [313, 98],
          [313, 16],
        ]
        const draw = board(host, 340, 119, '点三角尺的顶点选角，也可用下方按钮', (x, y) => {
          let best = 48,
            at = -1
          vertices.forEach(([a, b], i) => {
            const distance = Math.hypot(a - x, b - y)
            if (distance < best) {
              best = distance
              at = i
            }
          })
          if (at < 0) return
          const ruler = at < 3 ? 0 : 1
          pick[ruler] = [0, 2, 1, 0, 1, 0][at]
          selectors[ruler](pick[ruler])
          show()
        })
        const show = () => {
          const marks = vertices
            .map(([x, y], i) =>
              dot(
                x,
                y,
                5.1,
                [0, 2, 1][i] === pick[0] ||
                  (i === 3 && pick[1] === 0) ||
                  (i === 5 && pick[1] === 0) ||
                  (i === 4 && pick[1] === 1)
                  ? coral
                  : navy,
              ),
            )
            .join('')
          draw(
            '<path d="M20 98 H160 V17.17Z" fill="#c9eee6" stroke="#248c91" stroke-width="3"/><path d="M231 98 H313 V16Z" fill="#ffe6a7" stroke="#cb8822" stroke-width="3"/>' +
              marks +
              word(67, 86, '30°', 13) +
              word(141, 45, '60°', 13) +
              word(140, 84, '90°', 13) +
              word(297, 50, '45°', 13) +
              word(265, 85, '45°', 13) +
              word(295, 85, '90°', 13) +
              word(197, 68, ['＋', '−'][pick[2]] ?? '?', 22, coral),
          )
        }
        ;[
          ['甲尺 30°', '甲尺 60°', '甲尺 90°'],
          ['乙尺 45°', '乙尺 90°'],
          ['相加', '大角减小角'],
        ].forEach((labels, k) => {
          const select = controls(
            host,
            labels,
            (i) => {
              pick[k] = i
              select(i)
              show()
            },
            ['第一把尺', '第二把尺', '拼法'][k],
          )
          selectors[k] = select
        })
        show()
        return () => {
          if (pick.includes(-1)) return '两把尺各选一个角，再选一种拼法。'
          const result = combineAngles(first[pick[0]], second[pick[1]], pick[2] === 1)
          return result === target ? true : `现在拼成了 ${result}°。换一个角或换一种拼法试试。`
        }
      },
    }
  }
  const x = stage === 1 ? roll(32, 74) : roll(47, 70)
  const a = stage === 1 ? roll(32, 65) : 90
  const b = stage === 1 ? 180 - x - a : 270 - 3 * x
  const spans = stage === 1 ? [a, x, b] : [90, b, x * 2, x]
  const names = stage === 1 ? [`${a}°`, '?', `${b}°`] : ['90°', `${b}°`, '乙', '甲']
  return {
    title: stage === 1 ? '漏算的一束光' : '整圈巡航',
    prompt:
      stage === 1
        ? `小津用 180° 减去 ${a}°，就说问号处是 ${180 - a}°。三束光刚好铺成平角，请改正。`
        : '四束光正好扫完一周。乙角是甲角的 2 倍，甲角和乙角各是多少度？',
    hints: [
      stage === 1 ? '看平角的一条边到另一条边，数数共有几部分。' : '周角是 360°。先求甲、乙两个角合起来的度数。',
      stage === 1 ? '从 180° 中依次减去两个已知角。' : '甲看成 1 份，乙就是 2 份。用剩余度数除以 3。',
    ],
    why:
      stage === 1
        ? `180° − ${a}° − ${b}° ＝ ${x}°。两个已知角都要减去。`
        : `两角合计 360° − 90° − ${b}° ＝ ${x * 3}°。甲角是 ${x * 3}° ÷ 3 ＝ ${x}°，乙角是 ${x * 2}°。`,
    mount(host) {
      const y = stage === 1 ? 115 : 96,
        r = stage === 1 ? 102 : 86
      let start = 0
      const svg = spans
        .map((span, i) => {
          const wedge =
            sector(168, y, r, start, span, ['#a4e3db', '#ffda89', '#acf', '#ffb097'][i], navy) +
            word(...point(168, y, r * 0.675, start + span / 2), names[i], 15)
          start += span
          return wedge
        })
        .join('')
      board(host, 336, stage === 1 ? 134 : 192, '相邻的几束光')(svg + dot(168, y, 4.8, navy))
      const check = numberCheck(
        host,
        stage === 1 ? '问号处' : '甲角',
        x,
        '°',
        stage === 1 ? '除了右边的角，还要减去左边的角。' : '先去掉两个已知角，余下的度数平均分成 3 份。',
      )
      const twice = stage === 2 ? numberCheck(host, '乙角', x * 2, '°', '乙角是甲角的 2 倍。') : null
      return () => {
        const value = check()
        return value === true && twice ? twice() : value
      }
    },
  }
}
export const light: Maker = (group, stage, seed) => {
  const roll = shapeRoll(seed, group * 991 + stage * 187)
  return [classification, measure, drawAngle, clockJob, angles][group](stage, roll)
}
