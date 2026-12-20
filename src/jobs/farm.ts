import { choices, numberField, type Job, type Maker } from './types.ts'
import { board, controls, dot, line, word, numberCheck, shapeRoll } from './light.ts'

export const farmGroups = ['平行与垂直', '过点作垂线', '四边形分类', '拼合与分割']
type Point = [number, number]
type Roll = ReturnType<typeof shapeRoll>
const ink = '#164862',
  blue = '#107da5',
  grass = '#187b65',
  red = '#c54c24',
  yellow = '#ffcc51'
const rad = Math.PI / 180
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
const move = (x: number, y: number, d: number, a: number): Point => [
  x + Math.cos(a * rad) * d,
  y + Math.sin(a * rad) * d,
]
const gridPoint = ([x, y]: Point): Point => [40 + x * 28, 17 + y * 28]
const polygon = (points: Point[], fill: string, stroke = grass, w = 3) =>
  `<polygon points="${points.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`
const stake = (p: Point, active = false) =>
  dot(...gridPoint(p), active ? 8 : 5.5, active ? yellow : '#fff5d2', active ? red : ink)
const join = (p: Point, q: Point, col = red, w = 3) => line(...gridPoint(p), ...gridPoint(q), col, w)
const gridShape = (points: Point[]) => polygon(points.map(gridPoint), '#c6e8a3bf')
const grid = Array.from(
  { length: 11 },
  (_, i) => join([i, 0], [i, 6], '#b7dcd0', 1) + (i <= 6 ? join([0, i], [10, i], '#b7dcd0', 1) : ''),
).join('')
function dashed(from: Point, to: Point, col: string) {
  return `<g stroke-dasharray="6 6">${line(...from, ...to, col, 2.4)}</g>`
}
function leaf(x: number, y: number) {
  return `<g transform="translate(${x} ${y})"><path d="M0 14V0" stroke="#377752" stroke-width="2.6"/><path d="M0 8Q-11 9-12-2Q-2-3 0 8M0 3Q0-9 11-10Q13 0 0 3" fill="#459655"/></g>`
}
const field = grid + leaf(18, 30) + leaf(341, 150)
const route = (x: number, y: number, length: number, a: number, color: string, width = 5) =>
  line(...move(x, y, -length / 2, a), ...move(x, y, length / 2, a), color, width)
function knob(x: number, y: number) {
  return dot(x, y, 8, yellow, red) + dot(x, y, 2.6, ink)
}
const clockwise = (v: number) => ((v % 180) + 180) % 180
export function perpendicular(a: Point, b: Point) {
  return (a[0] !== 0 || a[1] !== 0) && (b[0] !== 0 || b[1] !== 0) && a[0] * b[0] + a[1] * b[1] === 0
}
export function parallel(a: Point, b: Point) {
  return (a[0] !== 0 || a[1] !== 0) && (b[0] !== 0 || b[1] !== 0) && a[0] * b[1] === a[1] * b[0]
}
function pickMany(host: HTMLElement, labels: string[], aria: string[], limit = labels.length) {
  const group = document.createElement('div')
  group.className = 'geo-picks'
  group.style.setProperty('--geo-cols', labels.length === 4 ? '4' : '3')
  const state = new Set<number>()
  const buttons = labels.map((label, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.innerHTML = label
    btn.setAttribute('aria-label', aria[i])
    btn.setAttribute('aria-pressed', 'false')
    btn.onclick = () => {
      if (state.has(i)) state.delete(i)
      else {
        if (state.size === limit) state.delete([...state][0])
        state.add(i)
      }
      buttons.forEach((b, index) => b.setAttribute('aria-pressed', String(state.has(index))))
    }
    group.append(btn)
    return btn
  })
  host.append(group)
  return state
}
function lines(stage: number, roll: Roll): Job {
  const a = [15, 30, 45, 135, 150, 165][roll(0, 5)]
  if (stage === 0)
    return {
      title: '铺第二条水管',
      prompt: '让右边的黄尺和左边的蓝管互相平行。点黄尺周围或拖着端点转动，也可以按按钮。',
      hints: ['先看看蓝管是哪一端高。', '想象把蓝管平移到右边，黄尺要能和它完全重合。'],
      why: '两条直线在同一平面内，方向相同而且不重合。无论怎样延长都不会相交，所以它们互相平行。',
      mount(host) {
        let value = 90
        const draw = board(host, 360, 182, '蓝管和可转动的黄色直尺', (x, y) => {
          if (x < 176 || Math.hypot(x - 267, y - 91) < 15) return
          value = clockwise(Math.round(Math.atan2(y - 91, x - 267) / rad / 5) * 5)
          show()
        })
        function show() {
          let ticks = ''
          for (let k = -6; k <= 6; k++) ticks += line(k * 10, -8, k * 10, k % 2 ? -3 : 1, '#90581c', 1.5)
          const ruler = `<g transform="translate(267 91) rotate(${value})"><rect x="-68" y="-9" width="136" height="18" rx="4" fill="#ffdf73" stroke="#ba7722" stroke-width="2"/>${ticks}${knob(67, 0)}${dot(0, 0, 4, ink)}</g>`
          draw(
            dot(93, 91, 79, '#f8fffe', '#d1e9e2') +
              dot(267, 91, 80, '#f8fffe', '#d1e9e2') +
              [93, 267]
                .map((x) => line(x - 78, 91, x + 78, 91, '#d4e7e3', 1.6) + line(x, 13, x, 169, '#d4e7e3', 1.6))
                .join('') +
              route(93, 91, 131, a, ink, 13) +
              route(93, 91, 132, a, blue, 9) +
              route(93, 91, 132, a, '#94dfea', 2) +
              ruler,
          )
        }
        show()
        controls(
          host,
          ['逆转 15°', '逆转 5°', '顺转 5°', '顺转 15°'],
          (i) => {
            value = clockwise(value + [-15, -5, 5, 15][i])
            show()
          },
          '旋转直尺',
        )
        return () => (value === a ? true : '把黄尺想象成能平移的蓝管。检查两端的高低和倾斜程度。')
      },
    }
  if (stage === 1) {
    const pair = roll(0, 2)
    const slope = [-20, -35, -45][roll(0, 2)]
    const other = pair === 0 ? slope : pair === 1 ? slope + 90 : 20
    return {
      title: '路短就平行吗',
      prompt: '巡田员说“两段小路现在没碰到，所以一定平行”。先延长两条直线，再判断图中的关系。',
      hints: ['只看一小截，不能判断它们会不会相交。', '若延长后相交，看看交角是不是直角。垂直是一种特殊的相交。'],
      why: [
        '这一次延长后两条线依旧平行。只看原先的两小段不够，还要看方向。',
        '两条直线延长后相交成直角，所以互相垂直。',
        '它们延长后相交，形成的角不是直角。',
      ][pair],
      mount(host) {
        let extended = false
        const draw = board(host, 360, 205, '两段可以沿原方向延长的田间小路')
        const show = () => {
          let paths = ''
          for (const i of [0, 1]) {
            const axis = i === 0 ? slope : other
            const off = pair === 0 ? (i ? -24 : 24) : 0
            const dir = i === 0 ? -1 : 1
            const at = (n: number) => move(180, 103 + off, n, axis)
            const col = i === 0 ? blue : red
            if (extended) paths += dashed(at(-104), at(104), col)
            paths += line(...at(dir * 48), ...at(dir * 104), col, 6)
          }
          if (extended && pair === 1)
            paths += `<path d="M-15 0V15H0" transform="translate(180 103) rotate(${slope})" fill="none" stroke="${ink}" stroke-width="2.5"/>`
          draw(paths + leaf(23, 34) + leaf(332, 166))
        }
        show()
        const mark = controls(host, ['延长两条路'], () => {
          extended = true
          mark(0)
          show()
        })
        const get = choices(host, ['平行', '垂直', '相交但不垂直'])
        return () =>
          !extended
            ? '先点“延长两条路”，沿着原来的方向看。'
            : get() === pair
              ? true
              : '先看延长线有没有交点。若有交点，再找直角标记。'
      },
    }
  }
  const shift = roll(0, 5) * 15
  const dirs = [0, 30, 75, 90].map((v) => clockwise(shift + v))
  for (let k = 3; k > 0; k--) {
    const i = roll(0, k)
    ;[dirs[k], dirs[i]] = [dirs[i], dirs[k]]
  }
  const names = ['甲', '乙', '丙', '丁']
  const valid = dirs.map((d, i) => (dirs.includes(clockwise(d + 90)) ? names[i] : '')).filter(Boolean)
  return {
    title: '挑选十字支架',
    prompt: '四根栏杆只平移、不转动。点出两根能搭成直角的栏杆。再点一次可以取消。',
    hints: ['互相垂直的两条线相交成直角，斜放也可以。', '想象把其中一根绕中点转四分之一圈。看看它能与哪根平行。'],
    why: `${valid.join('和')}的方向相差 90°。把它们的中点移到一起，就形成四个直角。`,
    mount(host) {
      const state = pickMany(
        host,
        dirs.map((d, i) => {
          let s = ''
          for (let j = 1; j <= 5; j++)
            s += line(j * 16, 4, j * 16, 92, '#cee3dc', 1) + line(4, j * 16, 92, j * 16, '#cee3dc', 1)
          return `<svg viewBox="0 0 96 96">${s}${route(48, 48, 79, d, ink, 9)}${route(48, 48, 78, d, blue, 5)}${dot(48, 48, 3, white)}</svg>${names[i]}`
        }),
        names,
        2,
      )
      return () =>
        state.size !== 2
          ? '请选两根栏杆。'
          : valid.every((n) => state.has(names.indexOf(n)))
            ? true
            : '把两条线的中点重合，再看能不能围出直角。'
    },
  }
}
const white = '#fffdf2'
// The grid snaps to a finite set of real stakes. For oblique canals the
// closest stake is selected by planar distance, not by x alone.
function movable(
  host: HTMLElement,
  options: Point[],
  initial: number,
  label: string,
  picture: (q: Point) => string,
  buttons = ['上一处', '下一处'],
) {
  let current = initial
  const draw = board(host, 360, 202, label, (x, y) => {
    let best = Infinity
    options.forEach((p, i) => {
      const [a, b] = gridPoint(p),
        dist = (x - a) ** 2 + (y - b) ** 2
      if (dist < best) {
        best = dist
        current = i
      }
    })
    show()
  })
  function show() {
    const q = options[current]
    draw(
      field +
        picture(q) +
        options
          .map((p) =>
            options.length === 77 ? dot(...gridPoint(p), 2.15, '#75b6a4') : dot(...gridPoint(p), 3.8, white, grass),
          )
          .join('') +
        stake(q, true),
    )
  }
  if (options.length === 77) {
    controls(
      host,
      ['向左', '向右', '向上', '向下'],
      (i) => {
        const [a, b] = options[current]
        current = clamp(a + [-1, 1, 0, 0][i], 0, 10) + 11 * clamp(b + [0, 0, -1, 1][i], 0, 6)
        show()
      },
      label,
    )
  } else
    controls(
      host,
      buttons,
      (i) => {
        current = clamp(current + (i ? 1 : -1), 0, options.length - 1)
        show()
      },
      label,
    )
  show()
  return () => options[current]
}
function irrigation(stage: number, roll: Roll): Job {
  const mark = (p: Point) => stake(p) + word(gridPoint(p)[0] - 14, gridPoint(p)[1] - (p[1] === 0 ? 7 : 15), 'P', 16)
  if (stage === 0) {
    const x = roll(2, 8),
      height = roll(2, 5),
      p: Point = [x, 5 - height]
    const opts: Point[] = Array.from({ length: 11 }, (_, i) => [i, 5])
    return {
      title: '最短的引水管',
      prompt: '每格边长 1 米。把黄桩移到蓝渠上，让 P 到黄桩的水管最短，再填管长。',
      hints: ['从渠外一点往渠边连线，垂直的线段最短。', '蓝渠水平，黄桩应该在 P 正下方。数格子，不数格点。'],
      why: `垂线段最短。从 P 竖直到水渠有 ${height} 格，所以管长是 ${height} 米。`,
      mount(host) {
        const q = movable(
          host,
          opts,
          x > 5 ? 2 : 9,
          '点水渠上的桩位',
          (q) => join([0, 5], [10, 5], blue, 9) + join(p, q) + mark(p),
          ['左移一格', '右移一格'],
        )
        const check = numberCheck(host, '管长', height, '米', '从 P 到水渠数一数，中间有几段完整的格子？')
        return () => (q()[0] === x ? check() : '把黄桩移到 P 的正下方，让水管和水渠形成直角。')
      },
    }
  }
  if (stage === 1) {
    const sign = roll(0, 1) ? 1 : -1,
      k = roll(-1, 1)
    const opts: Point[] = Array.from({ length: 7 }, (_, i) => [i + 2, 3 + sign * (i - 3)])
    const answer = opts[k + 3],
      d = roll(1, 2)
    const p: Point = [answer[0] + d, answer[1] - sign * d]
    return {
      title: '修好斜渠边的小路',
      prompt: '小津顺着方格竖着走，没和斜渠形成直角。移动黄桩，让从 P 出发的橙色小路垂直于蓝渠。',
      hints: [
        '竖线只与水平线垂直。转动纸张，想象蓝渠变成水平线。',
        '蓝渠沿方格的一条对角线走，小路要沿另一条对角线走。',
      ],
      why: `从 P 向左走 ${d} 格，再向${sign > 0 ? '下' : '上'}走 ${d} 格找到垂足。连接两点，小路和蓝渠相交成直角。`,
      mount(host) {
        const q = movable(
          host,
          opts,
          k + 3 + d,
          '调整斜渠上的垂足',
          (q) => join(opts[0], opts[6], blue, 8) + join(p, q) + mark(p),
          ['沿渠向左', '沿渠向右'],
        )
        return () =>
          perpendicular([1, sign], [q()[0] - p[0], q()[1] - p[1]])
            ? true
            : '橙线需要沿方格的另一条对角线，才会与蓝渠成直角。'
      },
    }
  }
  const sign = roll(0, 1) ? 1 : -1
  const k = roll(-1, 1)
  const p: Point = [5 + k * 2, 3 + sign * k]
  const opts: Point[] = Array.from({ length: 77 }, (_, i) => [i % 11, Math.floor(i / 11)] as Point)
  const canal: Point[] = [
    [1, 3 - sign * 2],
    [9, 3 + sign * 2],
  ]
  return {
    title: '给菜地加一道横栏',
    prompt: 'P 在斜栏杆上。另点任意一个格点，把 P 和黄桩连起来，做一根与蓝栏杆垂直的横栏。',
    hints: [
      '同一个 P 可以向两边画垂线，落在同一条直线上都算对。',
      '蓝线向右 2 格时竖着走 1 格。横栏向右 1 格时要向相反的上下方向走 2 格。',
    ],
    why: `蓝栏杆向右 2 格、向${sign > 0 ? '下' : '上'} 1 格。横栏向右 1 格、向${sign > 0 ? '上' : '下'} 2 格，正好转了一个直角。反向延长也对。`,
    mount(host) {
      const q = movable(
        host,
        opts,
        11 * p[1] + p[0] + 2,
        '在方格上选横栏的另一端',
        (q) => join(canal[0], canal[1], blue, 7) + join(p, q, red, 4) + mark(p),
        ['上一个格点', '下一个格点'],
      )
      return () =>
        perpendicular([2, sign], [q()[0] - p[0], q()[1] - p[1]])
          ? true
          : 'P 和黄桩要分开。把“横着 2 格、竖着 1 格”转四分之一圈试试。'
    },
  }
}

export function parallelPairs(points: Point[]) {
  const edges = points.map(([x, y], i) => [points[(i + 1) % 4][0] - x, points[(i + 1) % 4][1] - y] as Point)
  return Number(parallel(edges[0], edges[2])) + Number(parallel(edges[1], edges[3]))
}
const shapes: { name: string; points: Point[] }[] = [
  {
    name: '长方形',
    points: [
      [13, 19],
      [107, 19],
      [107, 73],
      [13, 73],
    ],
  },
  {
    name: '正方形',
    points: [
      [27, 11],
      [93, 11],
      [93, 77],
      [27, 77],
    ],
  },
  {
    name: '斜放的平行四边形',
    points: [
      [39, 14],
      [111, 14],
      [80, 74],
      [8, 74],
    ],
  },
  {
    name: '梯形',
    points: [
      [32, 17],
      [75, 17],
      [111, 73],
      [10, 73],
    ],
  },
  {
    name: '没有平行对边的四边形',
    points: [
      [17, 19],
      [104, 8],
      [87, 73],
      [29, 61],
    ],
  },
  {
    name: '菱形',
    points: [
      [60, 8],
      [111, 44],
      [60, 80],
      [9, 44],
    ],
  },
]
function quadrangles(stage: number, roll: Roll): Job {
  if (stage === 0) {
    const tiles = shapes.slice()
    for (let k = 5; k > 0; k--) {
      const i = roll(0, k)
      ;[tiles[k], tiles[i]] = [tiles[i], tiles[k]]
    }
    return {
      title: '给平行四边形挂牌',
      prompt: '点亮所有两组对边分别平行的菜地。特殊的平行四边形也要选，点错可以取消。',
      hints: [
        '按顺序检查两组对边。只有一组平行的是梯形。',
        '长方形和正方形的两组对边也都分别平行。观察斜着放的图形。',
      ],
      why: '长方形、正方形、菱形和图中斜着的平行四边形都有两组平行的对边。一个图形可以属于好几类。',
      mount(host) {
        const picked = pickMany(
          host,
          tiles.map(
            (tile, i) =>
              `<svg viewBox="0 0 120 88">${polygon(tile.points, '#b7e795')}${tile.points.map((p) => dot(...p, 4, '#f9c059', ink)).join('')}</svg>${'甲乙丙丁戊己'[i]}`,
          ),
          tiles.map((_, i) => '菜地' + '甲乙丙丁戊己'[i]),
        )
        return () => {
          if (!picked.size) return '点一块或多块菜地。'
          if ([...picked].some((i) => parallelPairs(tiles[i].points) !== 2))
            return '选中的菜地里，有的没有两组平行的对边。'
          return tiles.every((tile, i) => picked.has(i) === (parallelPairs(tile.points) === 2))
            ? true
            : '还没找全，看看方方正正或斜着的菜地。'
        }
      },
    }
  }
  const bottom = roll(4, 6),
    height = roll(2, 4)
  if (stage === 1) {
    const gap = roll(1, 3),
      left = 2
    const opts: Point[] = Array.from({ length: 8 }, (_, i) => [i + 3, 5 - height])
    return {
      title: '改造矩形菜圃',
      prompt: `小津把长方形当成了梯形。移动右上角黄桩，改成直角梯形，让上底比下底短 ${gap} 格。`,
      hints: ['梯形只有一组对边平行。左边保持竖直，保留两个直角。', '先数下底，再把右上角的木桩从原位往左移。'],
      why: `上底长 ${bottom} − ${gap} ＝ ${bottom - gap} 格。上下底平行，另两边不平行，并且有两个直角。`,
      mount(host) {
        const q = movable(
          host,
          opts,
          bottom - 1,
          '调节梯形上底',
          (q) => {
            const corners: Point[] = [[left, 5 - height], q, [left + bottom, 5], [left, 5]]
            return gridShape(corners) + corners.map((p) => stake(p)).join('')
          },
          ['上底缩短', '上底加长'],
        )
        return () =>
          q()[0] === left + bottom - gap
            ? true
            : q()[0] === left + bottom
              ? '上底和下底仍然一样长，还是个长方形。'
              : '比较两条水平边相差多少格，检查哪条更短。'
      },
    }
  }
  const dx = roll(1, 2),
    a: Point = [1, 5],
    b: Point = [1 + bottom, 5],
    d: Point = [1 + dx, 5 - height]
  const opts: Point[] = Array.from({ length: 10 - d[0] }, (_, i) => [d[0] + 1 + i, 5 - height])
  return {
    title: '找回第四根桩',
    prompt: '围出平行四边形。上边左端已固定，请点上边右端的位置，再填以最下面的边为底时的高。每格边长 1 米。',
    hints: ['上边和下边既要平行，也要一样长。', '高是两条平行线之间的垂直距离，不能沿斜边数。'],
    why: `上、下两边都长 ${bottom} 米。两条水平边之间竖着相隔 ${height} 格，高是 ${height} 米。`,
    mount(host) {
      const q = movable(
        host,
        opts,
        1,
        '移动右上角的木桩',
        (q) => gridShape([a, b, q, d]) + [a, b, d].map((p) => stake(p)).join(''),
        ['向左一格', '向右一格'],
      )
      const check = numberCheck(host, '高', height, '米', '竖直数上下底之间的格数。')
      return () => (q()[0] === b[0] + dx ? check() : '上下两边的长度还不相同，左右两边就不能平行。')
    },
  }
}
export function squareCut(width: number, height: number, distance: number) {
  return height > 0 && width > height && (distance === height || width - distance === height)
}
function cuts(stage: number, roll: Roll): Job {
  if (stage === 0) {
    const short = roll(2, 4),
      long = short + roll(2, 4),
      h = roll(2, 4)
    return {
      title: '梯形拼成一块田',
      prompt: `两块完全相同的直角梯形，上底 ${short} 米、下底 ${long} 米、高 ${h} 米。把黄地旋转到斜边贴合，拼成长方形，再求水平方向的边长。`,
      hints: [
        '两条斜边要平行，较短的底要与另一块较长的底接起来。',
        '拼好后看长方形上边，它由一个上底和一个下底组成。',
      ],
      why: `把其中一块转半圈，斜边贴合。拼成的长方形水平边长 ${short} ＋ ${long} ＝ ${short + long} 米。`,
      mount(host) {
        let rotation = 0
        const draw = board(host, 360, 156, '旋转一块梯形，与另一块拼成长方形')
        const unit = Math.min(19, 125 / long)
        function show() {
          const w = long * unit,
            t = short * unit,
            r = h * unit
          const shape: Point[] = [
            [-w / 2, -r / 2],
            [t - w / 2, -r / 2],
            [w / 2, r / 2],
            [-w / 2, r / 2],
          ]
          const m = rotation === 180
          const piece = (x: number, a: number, color: string, stroke: string) =>
            `<g transform="translate(${x} 78) rotate(${a})">${polygon(shape, color, stroke, 2.5)}${dot(-w / 2 + 10, r / 2 - 10, 3.9, stroke)}</g>`
          draw(
            piece(m ? 180 - t / 2 : 87, 0, '#afe3af', grass) +
              piece(m ? 180 + t / 2 : 273, rotation, '#ffe39d', '#c58427'),
          )
        }
        show()
        controls(
          host,
          ['向左转 90°', '向右转 90°'],
          (i) => {
            rotation = (rotation + (i ? 90 : 270)) % 360
            show()
          },
          '旋转黄地',
        )
        const check = numberCheck(
          host,
          '水平边长',
          short + long,
          '米',
          '不是两个下底相加。看长方形的上边由哪两段拼成。',
        )
        return () => (rotation === 180 ? check() : '继续转动黄色地块，让两块地的斜边重合。')
      },
    }
  }
  if (stage === 1) {
    const shift = roll(1, 3),
      x = roll(5, 7),
      h = roll(2, 4)
    const top: Point[] = [
        [1 + shift, 5 - h],
        [x, 5 - h],
        [x + shift, 5 - h],
      ],
      bottom: Point[] = [
        [1, 5],
        [1 + shift, 5],
        [x, 5],
      ]
    return {
      title: '切出一个直角梯形',
      prompt: '原来的分界线切出了两个三角形。点上、下边各一根桩，改成一个三角形和一个直角梯形。',
      hints: ['分界线有一端在角上，另一端在对边的中间。', '从顶点往对边作垂线，看看两边各有几条边。'],
      why: '从左上角竖直向下，或从右下角竖直向上都可以。分出的小块是直角三角形，另一块有一组平行边和两个直角。',
      mount(host) {
        let a = 0,
          b = 2
        const draw = board(host, 360, 202, '选择平行四边形上下边的两个分割点', (x, y) => {
          // Pick the row first so a tap on the bottom leaves the top alone.
          const row = y < (gridPoint(top[0])[1] + gridPoint(bottom[0])[1]) / 2 ? top : bottom
          let best = Infinity
          row.forEach((p, i) => {
            const distance = Math.abs(gridPoint(p)[0] - x)
            if (distance < best) {
              best = distance
              if (row === top) {
                a = i
              } else {
                b = i
              }
            }
          })
          show()
        })
        const upper = controls(
          host,
          ['上左', '上中', '上右'],
          (i) => {
            a = i
            show()
          },
          '上边木桩',
        )
        const lower = controls(
          host,
          ['下左', '下中', '下右'],
          (i) => {
            b = i
            show()
          },
          '下边木桩',
        )
        function show() {
          upper(a)
          lower(b)
          draw(
            field +
              gridShape([top[0], top[2], bottom[2], bottom[0]]) +
              polygon([top[0], top[a], bottom[b], bottom[0]].map(gridPoint), '#ffda87bd', 'none', 0) +
              join(top[a], bottom[b], red, 3.5) +
              [...top, ...bottom].map((p) => stake(p, p === top[a] || p === bottom[b])).join(''),
          )
        }
        show()
        return () => (top[a][0] === bottom[b][0] ? true : '把分界线对准竖直的格线，让它和上下两边都垂直。')
      },
    }
  }
  const height = roll(2, 4),
    width = height + roll(2, 5)
  const opts: Point[] = Array.from({ length: width - 1 }, (_, i) => [i + 2, 5])
  const perimeter = 2 * width
  return {
    title: '留出方形花田',
    prompt: `这块长方形地长 ${width} 米、宽 ${height} 米。移动竖线，在一侧切出最大的正方形。剩下那块地一圈要围多少米？每格边长 1 米。`,
    hints: [
      '最大的正方形边长等于原长方形的宽，左右两端都能切。',
      '剩下的长方形有两条边长等于原来的宽，另两条边长等于原来的长减去宽。',
    ],
    why: `正方形边长 ${height} 米。剩下两条相邻边分别长 ${width - height} 米和 ${height} 米，一圈是（${width - height} ＋ ${height}）× 2 ＝ ${perimeter} 米。`,
    mount(host) {
      const q = movable(
        host,
        opts,
        0,
        '调整方形花田的分界线',
        (q) => {
          const y = 5 - height,
            x = q[0]
          return (
            gridShape([
              [1, y],
              [1 + width, y],
              [1 + width, 5],
              [1, 5],
            ]) +
            polygon(
              [
                [1, y],
                [x, y],
                [x, 5],
                [1, 5],
              ].map((p) => gridPoint(p as Point)),
              '#ffcf74b3',
              'none',
              0,
            ) +
            join([x, y], q, red, 4)
          )
        },
        ['分界线向左', '分界线向右'],
      )
      const value = numberField(host, '剩余地块周长', '米')
      return () => {
        if (!squareCut(width, height, q()[0] - 1)) return '分界线两侧都还不是正方形。要让一边的长和宽相等。'
        if (!Number.isFinite(value())) return '还要填剩余地块的周长。'
        return value() === perimeter ? true : '先减去正方形的边长，再将剩下地块的四条边相加。'
      }
    },
  }
}
export const farm: Maker = (group, stage, seed) => {
  const roll = shapeRoll(seed, group * 613 + stage * 179)
  return [lines, irrigation, quadrangles, cuts][group](stage, roll)
}
