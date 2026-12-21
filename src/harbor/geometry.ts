import { choices, numberField, type Job, type Maker } from '../jobs/types.ts'
import { angleName, board, combineAngles, controls, dot, light, line, word } from '../jobs/light.ts'
import { perpendicular } from '../jobs/farm.ts'

type Point = [number, number]
type Scene = (later: boolean, seed: number) => Job

const blue = '#185076',
  sea = '#087b77',
  rust = '#ba461f',
  gold = '#ffcd5e',
  milk = '#fffdf6'
const rad = Math.PI / 180
const polar = (x: number, y: number, r: number, a: number): Point => [
  x + r * Math.cos(a * rad),
  y - r * Math.sin(a * rad),
]
const polygon = (p: Point[], fill = '#b0e8d7', stroke = sea) =>
  `<polygon points="${p.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>`
const pin = (p: Point, movable = false) => dot(...p, movable ? 8 : 6, movable ? gold : milk, movable ? rust : blue)
const label = (host: HTMLElement, text: string) => {
  const row = document.createElement('div')
  row.className = 'hr-geo-label'
  row.textContent = text
  host.append(row)
  return row
}
const cycle = <T>(values: T[], seed: number) => values[(seed - 1) % values.length]
const names = ['锐角', '直角', '钝角', '平角', '周角']
function sweep(x: number, y: number, r: number, from: number, to: number, fill = '#ffe094', stroke = '#eca038') {
  if (to - from === 360) return dot(x, y, r, '#ffe094', '#eca038')
  return `<path d="M${x},${y}L${polar(x, y, r, from)}A${r},${r} 0 0 0 ${polar(x, y, r, to)}Z" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>`
}
function lamp(x: number, degree: number) {
  const y = degree === 360 ? 60 : 94
  return (
    sweep(x, y, 43, 0, degree) +
    line(x, y, x + 69, y, blue, 4) +
    (degree === 360
      ? `<path d="M${x + 36},70 l7,-13 7,13" fill="${rust}"/>`
      : line(x, y, ...polar(x, y, 69, degree), rust, 4)) +
    dot(x, y, 5, blue) +
    word(x, 119, degree + '°', 17)
  )
}
const classify: Scene = (later, seed) => {
  const turn = cycle([60, 180, 110, 90, 360, 40, 140], seed)
  const a = later ? cycle([125, 90, 360, 45, 180, 55, 135], seed) : turn
  const b = cycle([90, 360, 45, 145, 180, 130, 70], seed)
  if (later) {
    const n = 2 + (seed % 3)
    return {
      title: '给巡航灯装限位器',
      prompt: `巡航灯每次转的角度一样，沿同一方向转了 ${n} 次，一共转过 ${a * n}°。限位器应设为每次几度？每次扫过的是什么角？`,
      hints: [
        '限位器只管一次。先把总度数平均分给每次转动。',
        '以 90°、180° 和 360° 为界，先看有没有恰好转到这些度数。',
      ],
      why: `每次转 ${a * n}° ÷ ${n} ＝ ${a}°，是${angleName(a)}。要看一次实际转过的角，转完一圈也算 360°。`,
      mount(host) {
        const read = numberField(host, '每次', '°')
        const pick = choices(host, names)
        return () =>
          read() !== a
            ? '把每次的度数乘转动次数，看看是否等于总度数。'
            : names[pick()] === angleName(a) || '比较每次转过的角和直角、平角、周角。'
      },
    }
  }
  return {
    title: '给双塔分配灯罩',
    prompt: '两盏灯各有一种开合角。给左、右两座灯塔分别贴上角的名称。',
    hints: ['先找 90°、180° 和整整一圈的角。', '剩下的角中，比直角小的是锐角，比直角大又比平角小的是钝角。'],
    why: `左灯扫过 ${a}°，是${angleName(a)}。右灯扫过 ${b}°，是${angleName(b)}。看光束转过的度数，灯臂长短不影响角的大小。`,
    mount(host) {
      board(host, 340, 138, '两座灯塔的转角')(lamp(85, a) + line(170, 12, 170, 125, '#cbe0db', 1.5) + lamp(255, b))
      label(host, '左灯')
      const left = choices(host, names)
      label(host, '右灯')
      const right = choices(host, names)
      return () =>
        names[left()] !== angleName(a)
          ? '检查左灯，先读出朝右的灯臂转了多少度。'
          : names[right()] === angleName(b) || '再看看右灯，把它扫过的度数和 90°、180°、360° 比一比。'
    },
  }
}

// Every unordered pair of rays spans one angle here. All rays lie in a fan < 180°.
const beams: Scene = (later, seed) => {
  const n = cycle(later ? [6, 7, 5, 8] : [4, 6, 5, 7], seed)
  const count = (n * (n - 1)) / 2
  const angles = Array.from({ length: n }, (_, i) => 14 + (i * 152) / (n - 1))
  return {
    title: later ? '加装一束探照灯' : '编排码头灯光秀',
    prompt:
      (later
        ? '最左边的红色射线是新装的。比原来多出几个角？装好后一共有几个角？'
        : '同一灯座发出图中这些射线。任选两条合成一个角，一共能组成几个角？') + ' 试着点两个编号看夹角。',
    hints: [
      '共用一个端点，任意两条不同的射线都能组成一个角，隔着别的射线也行。',
      later
        ? '新射线能和每条旧射线各组成一个新角。把新角加到原来的总数上。'
        : '固定 1 号，和后面每一条配对。再固定 2 号，只配比它大的编号，依次往下。',
    ],
    why:
      (later ? `新灯对着原来的 ${n - 1} 条射线，新增 ${n - 1} 个角。` : '') +
      `从 1 号起，每条只和后面的射线配对，共 ${angles
        .slice(1)
        .map((_, i) => n - i - 1)
        .join(' ＋ ')} ＝ ${count} 个角。`,
    mount(host) {
      let pair: number[] = []
      const draw = board(host, 344, 164, '从右到左编号的同端点射线', (x, y) => {
        if (Math.hypot(x - 172, y - 145) < 57) return
        const angle = Math.atan2(145 - y, x - 172) / rad
        const i = angles.findIndex((a) => Math.abs(a - angle) < Math.min(14, 76 / (n - 1)))
        if (i < 0 || pair.includes(i)) return
        pair = [...pair.slice(-1), i]
        show()
      })
      const group = document.createElement('div')
      group.className = 'hr-geo-rays'
      host.append(group)
      const buttons = angles.map((_, i) => {
        const b = document.createElement('button')
        b.textContent = String(i + 1)
        b.type = 'button'
        b.setAttribute('aria-label', '射线 ' + (i + 1))
        b.onclick = () => {
          pair = pair.includes(i) ? pair.filter((k) => k !== i) : [...pair.slice(-1), i]
          show()
        }
        group.append(b)
        return b
      })
      function show() {
        const chosen = [...pair].sort((a, b) => a - b)
        draw(
          (chosen.length === 2 ? sweep(172, 145, 69, angles[chosen[0]], angles[chosen[1]]) : '') +
            angles
              .map((a, i) => {
                const on = pair.includes(i)
                buttons[i].setAttribute('aria-pressed', String(on))
                const col = later && i === n - 1 ? rust : on ? sea : blue
                const p = polar(172, 145, 124, a)
                return (
                  line(172, 145, ...polar(172, 145, 108, a), col, on ? 5 : 2.8) +
                  dot(...p, 12, on ? gold : milk, col) +
                  word(...p, String(i + 1), 15, col)
                )
              })
              .join('') +
            dot(172, 145, 6, blue),
        )
      }
      show()
      const extra = later ? numberField(host, '新增', '个') : null
      const total = numberField(host, '一共', '个')
      return () =>
        extra && extra() !== n - 1
          ? '新射线能和所有旧射线配对，不能和自己配。'
          : total() === count ||
            (total() === n - 1
              ? '你数的是相邻的小角，还有跨过几束光的大角。'
              : '按编号分组数，1 和 2、2 和 1 算同一个角。')
    },
  }
}

// Keep the same ruler conventions, touch targets and one-degree adjustment as the main island.
const drawLight: Scene = (later, seed) => ({
  ...light(2, later ? 1 : 0, seed),
  title: later ? '修正西岸导向灯' : '给东岸灯塔定向',
})
const readLight: Scene = (later, seed) => ({
  ...light(1, later ? 2 : seed % 2 ? 1 : 0, seed),
  title: later ? '复测斜桥照明角' : '验收桥头灯臂',
})

// Show the joined or overlapping wedges without calculating the child's result for them.
function anglePreview(a: number, b: number, overlap: boolean) {
  const start = overlap ? Math.min(a, b) : a
  const end = overlap ? Math.max(a, b) : a + b
  const x = overlap ? 50 : 103,
    y = 107
  const ray = (angle: number, color: string) => line(x, y, ...polar(x, y, 86, angle), color, 3)
  return (
    sweep(x, y, 79, 0, start, '#b0e8d7', sea) +
    (start === end ? '' : sweep(x, y, 79, start, end)) +
    ray(0, overlap ? sea : rust) +
    ray(start, overlap ? rust : sea) +
    ray(end, rust) +
    dot(x, y, 5, blue) +
    word(258, 44, overlap ? end + '° − ' + start + '°' : a + '° ＋ ' + b + '°', 19) +
    word(258, 78, overlap ? (start === end ? '两个角重合' : '看黄色部分') : '看两块合起来', 15, rust)
  )
}
const triangles: Scene = (later, seed) => {
  const target = cycle(later ? [105, 15, 135, 75, 150, 120] : [75, 120, 15, 150, 105, 135], seed)
  return {
    title: later ? '补齐桥洞的半圆灯带' : '拼出码头灯架',
    prompt:
      (later ? `灯带要铺成平角，已装好 ${180 - target}°。拼出剩下的角。` : `灯架开口要做成 ${target}°。`) +
      ' 从两把三角尺各选一个角，再选拼法。',
    hints: [
      later ? '先算直线上的灯带还差几度。' : '两把尺各用一次。目标比尺上最小的角还小时，要试试相减。',
      '并排拼接时度数相加。让两个角的一条边重合，取多出来的部分就用大角减小角。',
    ],
    why:
      (later ? `剩下 180° − ${180 - target}° ＝ ${target}°。` : '') +
      (target === 15
        ? '可以用 45° − 30°，也能用 60° − 45°。'
        : `可用 ${[75, 105, 135].includes(target) ? 45 : 90}° ＋ ${target - ([75, 105, 135].includes(target) ? 45 : 90)}° 拼出 ${target}°。`),
    mount(host) {
      const a = [30, 60, 90],
        b = [45, 90]
      const draw = board(host, 340, 130, '左尺为三十、六十、九十度，右尺为四十五、四十五、九十度')
      let i = -1,
        j = -1,
        mode = -1
      const left = controls(
        host,
        a.map((n) => '甲 ' + n + '°'),
        (v) => {
          i = v
          show()
        },
        '甲尺',
      )
      const right = controls(
        host,
        b.map((n) => '乙 ' + n + '°'),
        (v) => {
          j = v
          show()
        },
        '乙尺',
      )
      const op = controls(
        host,
        ['并排相加', '大角减小角'],
        (v) => {
          mode = v
          show()
        },
        '拼法',
      )
      function show() {
        left(i)
        right(j)
        op(mode)
        if (i >= 0 && j >= 0 && mode >= 0) {
          draw(anglePreview(a[i], b[j], mode === 1))
          return
        }
        const mark = (x: number, y: number, d: number, on: boolean) => word(x, y, d + '°', 16, on ? rust : blue)
        draw(
          polygon([
            [17, 105],
            [161, 105],
            [161, 105 - 144 / Math.sqrt(3)],
          ]) +
            polygon(
              [
                [217, 105],
                [304, 105],
                [304, 18],
              ],
              '#ffe3a0',
              '#c68520',
            ) +
            mark(73, 90, 30, i === 0) +
            mark(142, 52, 60, i === 1) +
            mark(140, 90, 90, i === 2) +
            mark(256, 90, 45, j === 0) +
            mark(287, 58, 45, j === 0) +
            mark(287, 90, 90, j === 1) +
            word(184, 72, ['＋', '−'][mode] ?? '?', 21, rust) +
            word(75, 39, '甲尺') +
            word(230, 35, '乙尺') +
            (i < 0
              ? ''
              : pin(
                  (
                    [
                      [17, 105],
                      [161, 105 - 144 / Math.sqrt(3)],
                      [161, 105],
                    ] as Point[]
                  )[i],
                  true,
                )) +
            (j < 0 ? '' : j === 0 ? pin([217, 105], true) + pin([304, 18], true) : pin([304, 105], true)),
        )
      }
      show()
      return () => {
        if (i < 0 || j < 0 || mode < 0) return '从甲尺和乙尺各选一个角，再选拼法。'
        const r = combineAngles(a[i], b[j], mode === 1)
        return (
          r === target ||
          (later
            ? `拼出的 ${r}° 和原有的 ${180 - target}° 能合成一个平角吗？`
            : `拼成的是 ${r}°。试试换一个角，或换种拼法。`)
        )
      }
    },
  }
}

// Rotation changes the view but preserves the two right-angle intersections.
const streets: Scene = (later, seed) => {
  const [cross, along, other] = cycle(
    later ? ['cba', 'bac', 'abc', 'acb', 'bca', 'cab'] : ['abc', 'cab', 'bca', 'bac', 'acb', 'cba'],
    seed,
  )
  const rotation = cycle(later ? [21, -19, 13, -11] : [0, 12, -8, 18], seed)
  const text = `${along} ∥ ${other}，两条路延长也不相交。${cross} ⊥ ${along}，${cross} 也垂直于 ${other}，相交处是直角。`
  return {
    title: later ? '校对转向后的街区图' : '给海滨路立路牌',
    prompt: later
      ? `地图转了一个方向。第一块路牌要读作“${along} 与哪条路平行”？第二块要写“哪条路垂直于 ${other}”？`
      : '两块路牌都缺了符号。根据图中的三条直路，为每块路牌补上符号。',
    hints: [
      '同一平面内，两条直线一直延长也不相交，就互相平行。',
      '相交成直角的两条直线互相垂直。平行写作 ∥，垂直写作 ⊥。',
    ],
    why: text,
    mount(host) {
      board(
        host,
        340,
        200,
        '两条同向的海滨路与一条横穿它们的路',
      )(
        `<g transform="rotate(${rotation} 170 100)">` +
          line(53, 65, 278, 65, sea, 6) +
          line(53, 135, 278, 135, blue, 6) +
          line(156, 24, 156, 175, rust, 6) +
          '<path d="M157 81h15V66 M157 119h15v15" stroke="#184b66" stroke-width="2.5" fill="none"/>' +
          word(295, 65, along, 21, sea) +
          word(295, 135, other, 21, blue) +
          word(136, 28, cross, 21, rust) +
          '</g>',
      )
      const symbols = ['∥', '⊥']
      const chars = ['a', 'b', 'c']
      if (later) {
        label(host, along + ' ∥ □')
        const one = choices(
          host,
          chars.filter((c) => c !== along),
        )
        label(host, '□ ⊥ ' + other)
        const two = choices(
          host,
          chars.filter((c) => c !== other),
        )
        return () =>
          chars.filter((c) => c !== along)[one()] !== other
            ? '找和第一条路方向相同又不重合的那条路。'
            : chars.filter((c) => c !== other)[two()] === cross || '垂直的路延长后相交成直角。'
      }
      const pairs = cycle(
        [
          [
            [along, other],
            [along, cross],
          ],
          [
            [cross, other],
            [other, along],
          ],
        ],
        seed,
      )
      const read = pairs.map(([p, q]) =>
        choices(
          host,
          symbols.map((s) => p + ' ' + s + ' ' + q),
        ),
      )
      return () => {
        for (const [i, [p, q]] of pairs.entries()) {
          const right = p === cross || q === cross
          if (read[i]() !== Number(right)) return `再看 ${p} 和 ${q}。它们相交成直角，还是一直不相交？`
        }
        return true
      }
    },
  }
}

const gridPoint = ([x, y]: Point): Point => [25 + x * 29, 17 + y * 29]
const grid = Array.from(
  { length: 11 },
  (_, i) =>
    line(...gridPoint([i, 0]), ...gridPoint([i, 6]), '#b0d7d2', 1.2) +
    (i <= 6 ? line(...gridPoint([0, i]), ...gridPoint([10, i]), '#b0d7d2', 1.2) : ''),
).join('')
const sub = ([x, y]: Point, [a, b]: Point): Point => [x - a, y - b]
const step = ([x, y]: Point, [a, b]: Point, t = 1): Point => [x + a * t, y + b * t]
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)))
function drafting(host: HTMLElement, base: Point, scene: (q: Point) => string, caption: string) {
  let q: Point = base
  const draw = board(host, 340, 208, caption, (x, y) => move([(x - 25) / 29, (y - 17) / 29]))
  const delta: Point[] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]
  controls(host, ['向左', '向右', '向上', '向下'], (i) => move(step(q, delta[i])), '移动黄桩')
  function move([x, y]: Point) {
    q = [clamp(x, 10), clamp(y, 6)]
    draw(grid + scene(q) + (q[0] === base[0] && q[1] === base[1] ? '' : pin(gridPoint(q), true)))
  }
  move(q)
  return () => q
}

const dock: Scene = (later, seed) => {
  const dir: Point = cycle<Point>(
    later
      ? [
          [1, -1],
          [1, 0],
          [0, 1],
          [1, 1],
        ]
      : [
          [1, 0],
          [1, 1],
          [1, -1],
          [0, 1],
        ],
    seed,
  )
  const normal: Point = [-dir[1], dir[0]]
  const mid: Point = [cycle([4, 6, 5, 7, 3], seed), cycle([2, 4, 3], seed)]
  const p = later ? step(mid, normal, seed % 2 === 0 ? 2 : -2) : mid
  const reach = ([dx, dy]: Point) =>
    Math.min(dx === 0 ? Infinity : dx > 0 ? 10 - mid[0] : mid[0], dy === 0 ? Infinity : dy > 0 ? 6 - mid[1] : mid[1])
  const start = step(mid, dir, -reach([-dir[0], -dir[1]])),
    end = step(mid, dir, reach(dir))
  return {
    title: later ? '把栈桥接到最近的岸边' : '从码头桩画一条垂线',
    prompt: later
      ? '从岸外的红桩到蓝色岸线修一座最短的直桥。点岸线上的格点，放下黄桩。'
      : '红桩就在蓝色岸线上。点另一个格点，让红黄两桩的连线和岸线垂直。可以拖动或用箭头微调。',
    hints: [
      '让三角尺的一条直角边紧靠蓝线，沿蓝线滑动，直到另一条直角边经过红桩。',
      later
        ? '从红桩沿第二条直角边走到蓝线。若蓝线斜着走一格升一格，垂线就走一格降一格。'
        : '垂线经过红桩。蓝线横着时就竖着画，蓝线斜着时想想旋转后的直角。',
    ],
    why: later
      ? '从直线外一点到直线的所有线段中，垂直线段最短。黄桩要落在蓝线上，红黄连线和蓝线成直角。'
      : '直角的两条边互相垂直。通过线上一点只有一条垂线，黄桩在垂线的任意一侧都可以。',
    mount(host) {
      const read = drafting(
        host,
        p,
        (q) =>
          line(...gridPoint(start), ...gridPoint(end), blue, 5) +
          line(...gridPoint(p), ...gridPoint(q), rust, 3.5) +
          dot(...gridPoint(p), 7, rust, milk),
        '红桩与蓝色岸线，点格点画垂线',
      )
      return () => {
        const q = read()
        if (p[0] === q[0] && p[1] === q[1]) return '先点另一个格点，放下黄桩。'
        if (later && (q[0] - mid[0]) * dir[1] !== (q[1] - mid[1]) * dir[0]) return '黄桩还没落在蓝色岸线上。'
        return perpendicular(sub(q, p), dir) || '桥和蓝线还没成直角。想象把直角尺贴上去。'
      }
    },
  }
}

const garden: Scene = (later, seed) => {
  const w = cycle(later ? [6, 4, 5, 6, 5, 4] : [4, 6, 5, 4, 5, 6], seed),
    h = cycle(later ? [3, 2, 3, 2, 2, 3] : [2, 3, 2, 3, 3, 2], seed)
  const p: Point = later ? [9, 6] : [1, 0]
  return {
    title: later ? '用整捆围栏改造花池' : '画出海边花池',
    prompt:
      (later ? `用完 ${(w + h) * 2} 米围栏围成长方形，宽 ${h} 米。` : `长方形花池长 ${w} 米，宽 ${h} 米。`) +
      '每格边长 1 米。红桩固定，点对角的格点自动连边。横着竖着都行。',
    hints: [
      later
        ? '周长里有两条长、两条宽。先把周长除以 2，再减去宽。'
        : '从红桩出发，沿格线数出第一条边。数格子之间的距离。',
      '在第一条边的尽头转直角，走完第二条边。这里就是和红桩相对的顶点。',
    ],
    why:
      (later ? `长是 ${(w + h) * 2} ÷ 2 − ${h} ＝ ${w} 米。` : '') +
      `从红桩沿格线走 ${w} 格，转直角后再走 ${h} 格。对边分别相等，四个角都是直角。`,
    mount(host) {
      const read = drafting(
        host,
        p,
        (q) => {
          const [a, b] = p,
            [x, y] = q
          const outline: Point[] = [p, [x, b], q, [a, y]]
          const wide = Math.abs(a - x),
            high = Math.abs(y - b)
          return (
            polygon(outline.map(gridPoint), '#97d9c591') +
            dot(...gridPoint(p), 7, rust, milk) +
            (wide && high ? word(...gridPoint([(a + x) / 2, (b + y) / 2]), wide + '×' + high, 15) : '')
          )
        },
        '长方形花池，选一个格点做对角顶点',
      )
      return () => {
        const [x, y] = sub(read(), p).map(Math.abs)
        if (!x || !y) return '两根桩不能在同一行或同一列。找对角的顶点。'
        if (Math.min(x, y) !== h) return '短边的格数和题目中的宽不一样。'
        return (
          Math.max(x, y) === w || (later ? '算算四条边的总长，围栏要刚好用完。' : '再数一次长边，数格子，别数格点。')
        )
      }
    },
  }
}

const deck: Scene = (later, seed) => {
  const bottom = cycle(later ? [12, 13, 10, 14, 11] : [10, 12, 11, 13, 14], seed)
  const side = cycle(later ? [7, 6, 8, 7, 5] : [6, 7, 5, 8, 6], seed)
  const angle = cycle(later ? [65, 50, 75, 60, 70] : [60, 70, 55, 65, 50], seed)
  const perimeter = 2 * (bottom + side)
  const scale = Math.min(230 / (bottom + side * Math.cos(angle * rad)), 109 / (side * Math.sin(angle * rad)))
  const a: Point = [(340 - (bottom + side * Math.cos(angle * rad)) * scale) / 2, 151]
  const b = step(a, [1, 0], bottom * scale),
    d = polar(...a, side * scale, angle),
    c = polar(...b, side * scale, angle)
  return {
    title: later ? '补齐观景台施工单' : '裁观景台的对边',
    prompt: later
      ? `平行四边形观景台的周长是 ${perimeter} 米，AD 长 ${side} 米，∠A 是 ${angle}°。求 CD 的长和 ∠B 的度数。`
      : `平行四边形地板的 AB 长 ${bottom} 米，∠A 是 ${angle}°。求 CD 的长和 ∠C 的度数。`,
    hints: [
      later
        ? '两条斜边一样长，剩下的两条边也一样长。先求一条斜边和一条底边共多长。'
        : '隔着图形相对的两条边是对边。先找 AB 的对边，再找 ∠A 的对角。',
      later ? '相邻两个角可以拼成平角。用 180° 减去已知角。' : '平行四边形的两组对边分别相等，两组对角也分别相等。',
    ],
    why: later
      ? `CD ＝ ${perimeter} ÷ 2 − ${side} ＝ ${bottom} 米。∠B 和 ∠A 相邻，∠B ＝ 180° − ${angle}° ＝ ${180 - angle}°。`
      : `CD 和 AB 是对边，所以 CD 长 ${bottom} 米。∠C 和 ∠A 是对角，所以 ∠C 也是 ${angle}°。`,
    mount(host) {
      const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      board(
        host,
        340,
        190,
        '平行四边形 ABCD，A 在左下，按逆时针顺序标记',
      )(
        polygon([a, b, c, d]) +
          sweep(...a, 33, 0, angle) +
          [a, b, c, d]
            .map(([x, y], i) => word(x + [-9, 9, 9, -9][i], y + [13, 13, -13, -13][i], 'ABCD'[i], 17))
            .join('') +
          word(...polar(...a, 54, angle / 2), angle + '°', 16, rust) +
          word(...step(mid(c, d), [0, -17]), '? 米', 17, rust) +
          (later
            ? word(...step(mid(a, d), [-26, 0]), side + ' 米')
            : word(...step(mid(a, b), [0, 17]), bottom + ' 米')) +
          word(...step(later ? b : c, [-19, later ? -17 : 16]), '?', 18, rust),
      )
      const length = numberField(host, 'CD', '米')
      const read = numberField(host, later ? '∠B' : '∠C', '°')
      return () =>
        length() !== bottom
          ? later
            ? '先把周长对半分，再减去相邻斜边的长度。'
            : 'AB 和 CD 是一组对边。'
          : read() === (later ? 180 - angle : angle) ||
            (later ? '相邻的两个角加起来应为平角。' : '∠C 和 ∠A 隔着中心，是相对的两个角。')
    },
  }
}

const roofs = ['直角梯形', '等腰梯形']
const members = ['上底', '下底', '腰', '高']
const roof: Scene = (later, seed) => {
  const kind = cycle(later ? [1, 0, 0, 1] : [0, 1, 1, 0], seed)
  const part = cycle(later ? [3, 2, 0, 1] : [2, 3, 1, 0], seed)
  const width = cycle([100, 120, 80, 110], seed)
  const gap = 220 - width
  return {
    title: later ? '平移屋脊改造雨棚' : '清点梯形雨棚的构件',
    prompt:
      (later
        ? `把上边整条移到合适的位置，拼出${roofs[kind]}。再给橙色线段选名称。`
        : '给雨棚的外轮廓选名称，再认出橙色线段是梯形的哪一部分。') + '虚线表示上、下底间的垂线段。',
    hints: [
      '梯形只有一组对边平行。两条平行边是底，另外两条边叫腰。',
      '两腰相等的是等腰梯形。一条腰垂直于底的是直角梯形。两底间垂直线段的长度就是高。',
    ],
    why: `${kind === 0 ? '一条腰垂直于底，有两个直角' : '两边伸出的长度相同，两条腰一样长'}，所以是${roofs[kind]}。橙色标出${['上方的平行边', '下方的平行边', '不平行的斜边', '两底之间的垂线段'][part]}，它是${members[part]}。`,
    mount(host) {
      let offset = later ? 1 : kind * 2
      const draw = board(host, 340, 165, '上底短、下底长的梯形雨棚，橙色线段待命名')
      function show() {
        const left = 60 + (gap * offset) / 4
        const a: Point = [left, 30],
          b: Point = [left + width, 30],
          c: Point = [280, 132],
          d: Point = [60, 132]
        const x = left + width / 2
        const col = part === 3 ? rust : blue
        draw(
          polygon([a, b, c, d]) +
            (part !== 3
              ? line(...[a, d, offset === 4 ? a : b][part], ...[b, c, offset === 4 ? d : c][part], rust, 6)
              : '') +
            `<g stroke-dasharray="6 6">${line(x, 30, x, 132, col, part === 3 ? 4 : 2.5)}</g>` +
            `<path d="M${x} 119h13v13" stroke="${col}" fill="none" stroke-width="2"/>` +
            (offset === 0 || offset === 4
              ? `<path d="M${offset === 0 ? 60 : 280} 114 h${offset === 0 ? 18 : -18}v18" fill="none" stroke="${blue}" stroke-width="2.5"/>`
              : '') +
            (later ? pin(a, true) + pin(b, true) : ''),
        )
      }
      show()
      if (later)
        controls(
          host,
          ['上边左移', '上边右移'],
          (i) => {
            offset = Math.max(0, Math.min(4, offset + (i ? 1 : -1)))
            show()
          },
          '移动屋脊',
        )
      const pick = later ? null : choices(host, roofs)
      label(host, '橙色线段')
      const name = choices(host, members)
      return () => {
        if (pick ? pick() !== kind : kind === 0 ? offset !== 0 && offset !== 4 : offset !== 2)
          return later
            ? kind === 0
              ? '让一条腰与底成直角。'
              : '对比左右两侧，看看两腰是否一样长。'
            : '仔细比较两条腰，找找有没有垂直于底的腰。'
        return name() === part || '平行的边是底，另外两边是腰。高要垂直于底。'
      }
    },
  }
}

const families = ['平行四边形', '梯形', '长方形', '正方形']
const lots: { points: Point[]; description: string; tags: number[] }[] = [
  {
    points: [
      [37, 12],
      [113, 12],
      [83, 68],
      [7, 68],
    ],
    description: '两组对边分别平行，有一个锐角',
    tags: [0],
  },
  {
    points: [
      [32, 12],
      [88, 12],
      [111, 68],
      [9, 68],
    ],
    description: '只有一组对边平行',
    tags: [1],
  },
  {
    points: [
      [12, 13],
      [108, 13],
      [108, 67],
      [12, 67],
    ],
    description: '四个角都是直角，长和宽不相等',
    tags: [0, 2],
  },
  {
    points: [
      [60, 4],
      [96, 40],
      [60, 76],
      [24, 40],
    ],
    description: '四条边一样长，四个角都是直角',
    tags: [0, 2, 3],
  },
]
function lotPicture(id: number) {
  const squareMark = 'M54 10l6 6 6-6'
  const rectangleMark = 'M12 23h10v-10'
  return (
    polygon(lots[id].points) +
    (id >= 2
      ? `<path d="${id === 3 ? squareMark : rectangleMark}" fill="none" stroke="${sea}" stroke-width="2"/>`
      : '')
  )
}
function checks(host: HTMLElement, labels: string[], pictures: boolean) {
  const el = document.createElement('div')
  el.className = 'hr-geo-checks' + (pictures ? ' hr-geo-pics' : '')
  host.append(el)
  const chosen = new Set<number>()
  labels.forEach((text, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.innerHTML = text
    b.setAttribute('aria-pressed', 'false')
    b.onclick = () => {
      if (chosen.has(i)) chosen.delete(i)
      else chosen.add(i)
      b.setAttribute('aria-pressed', String(chosen.has(i)))
    }
    el.append(b)
  })
  return chosen
}
const lotsGame: Scene = (later, seed) => {
  const id = cycle(later ? [0, 2, 1, 3] : [3, 2, 1, 0], seed)
  const order = cycle(
    [
      [3, 1, 2, 0],
      [2, 0, 3, 1],
      [1, 3, 0, 2],
      [0, 2, 1, 3],
    ],
    seed,
  )
  // Move matching plots when a shape returns, so the player must inspect the new blueprint.
  const shift = Math.floor((seed - 1) / 4) % 4
  order.push(...order.splice(0, shift))
  const correct = later ? order.flatMap((n, i) => (lots[n].tags.includes(id) ? [i] : [])) : lots[id].tags
  const why = later
    ? [
        '两组对边分别平行的地块都合格，长方形和正方形也在内。',
        '只有一组对边平行才是梯形。',
        '四个角都是直角就符合长方形的条件，正方形也符合。',
        '四条边相等且四个角都是直角。斜着放不改变图形的性质。',
      ][id]
    : `地块${lots[id].description}，符合的名称有${correct.map((i) => families[i]).join('、')}。`
  return {
    title: later ? '给建筑队圈地' : '一块地能挂几块牌',
    prompt: later
      ? `建筑队需要${families[id]}地块。选出所有能用的地块，点错可取消。`
      : `这块地${lots[id].description}。把它能用的名称都选上，点错可取消。`,
    hints: [
      '先看有几组平行对边。只有一组平行的归入梯形。',
      '再检查每个角和每条边。特殊的图形也满足一般图形的条件，正方形也属于长方形。',
    ],
    why: later ? `可选${correct.map((i) => '甲乙丙丁'[i]).join('、')}。${why}` : why,
    mount(host) {
      if (!later) board(host, 180, 92, '待挂牌的四边形')(`<g transform="translate(30 6)">${lotPicture(id)}</g>`)
      const selected = checks(
        host,
        later
          ? order.map((n, i) => `<svg viewBox="0 0 120 80" aria-hidden="true">${lotPicture(n)}</svg>${'甲乙丙丁'[i]}`)
          : families,
        later,
      )
      return () => {
        if (!selected.size) return '先选一项，也可以多选。'
        if ([...selected].some((i) => !correct.includes(i)))
          return '选入的项目里有不符合的。先数平行对边，再看角和边。'
        return selected.size === correct.length || '选中的都符合。再看看特殊的图形，它还可以属于哪一类？'
      }
    },
  }
}

const scenes: Scene[] = [
  classify,
  beams,
  drawLight,
  readLight,
  triangles,
  streets,
  dock,
  garden,
  deck,
  roof,
  lotsGame,
]
export const geometry: Maker = (group, stage, seed) => scenes[group](stage !== 0, seed)
