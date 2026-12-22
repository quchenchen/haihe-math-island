import { choices, numberField } from '../jobs/types.ts'
import type { Maker } from './types.ts'

type Point = [number, number]
const ink = '#234863',
  teal = '#087e80',
  gold = '#d67514',
  blue = '#3572ac'
const radians = Math.PI / 180
const point = (x: number, y: number, r: number, a: number): Point => [
  x + r * Math.cos(a * radians),
  y - r * Math.sin(a * radians),
]

function layer(host: HTMLElement, cls = '', html = '') {
  const box = document.createElement('div')
  box.className = 'dg-' + (cls || 'board')
  box.innerHTML = html
  host.append(box)
  return box
}

function key(host: HTMLElement, label: string, activate: () => void, name = label) {
  const b = document.createElement('button')
  b.className = 'dg-key'
  b.type = 'button'
  if (name !== label) b.setAttribute('aria-label', name)
  b.innerHTML = label
  b.onclick = activate
  host.append(b)
  return b
}

function select(host: HTMLElement, label: string, items: string[]) {
  const sel = document.createElement('select')
  sel.setAttribute('aria-label', label)
  sel.innerHTML = ['请选择', ...items].map((it) => `<option>${it}</option>`).join('')
  host.append(sel)
  return () => sel.selectedIndex - 1
}

function svg(h: number, body: string, name: string, w = 320) {
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name}" viewBox="0 0 ${w} ${h}" class="dg-svg" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
}
const dot = (p: Point, r = 4, fill = ink) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${fill}"/>`
const line = (a: Point, b: Point, stroke = ink, width = 2, extra = '') =>
  `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`
const poly = (pts: Point[], fill: string, stroke = ink, width = 2) =>
  `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const word = (p: Point, s: string | number, size = 15, fill = ink, rotate = 0) =>
  `<text x="${p[0]}" y="${p[1]}" fill="${fill}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="750" transform="rotate(${rotate} ${p.join(' ')})">${s}</text>`
function sector(o: Point, r: number, a: number, b: number, fill: string) {
  return `<path d="M${o}L${point(...o, r, a)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${point(...o, r, b)}Z" fill="${fill}" stroke="${ink}" stroke-width="1.2"/>`
}

// Folding in the reverse direction is also an exercise in doubling.
const folds: Maker = (v) => {
  const angles = [
    [360, 180, 90, 45],
    [45, 90, 180, 360],
    [180, 90, 45, 90],
  ][v]
  const names = ['锐角', '直角', '钝角', '平角', '周角']
  const kind = (a: number) => (a === 360 ? 4 : a === 180 ? 3 : a === 90 ? 1 : 0)
  const start = v === 2 ? '1 平角' : '1 周角'
  const units = v === 0 ? ['平角', '直角'] : ['直角', '个 45° 角']
  const goals = [
    [2, 4],
    [4, 8],
    [2, 4],
  ][v]
  const rule = angles
    .slice(1)
    .map((a, i) => `${angles[i]}°${a > angles[i] ? ' × ' : ' ÷ '}2 = ${a}°，是${names[kind(a)]}。`)
  return {
    title: '纸扇变变变',
    prompt: [
      '一周角是 360°。把圆纸片连续对折三次。每次形成多少度的角？叫什么角？再拼一拼周角。',
      '从折好的 45° 纸扇开始，每次展开一层。记录三次展开的结果，再拼一个周角。',
      '把半圆纸对折两次，再展开一层。填出每一步的角度和角名，再拼一个平角。',
    ][v],
    strategy: '对折减半，展开加倍',
    hints: ['沿着过圆心的折痕折，两个小角一样大。', '对折就除以 2，展开一层就乘 2。看看几个小角能拼满一圈或半圈。'],
    steps: rule.concat(`${start} = ${goals[0]}${units[0]} = ${goals[1]}${units[1]}。`),
    why: `${angles
      .slice(1)
      .map((a) => `${a}°${names[kind(a)]}`)
      .join('、')}。${start}＝${goals[0]}${units[0]}＝${goals[1]}${units[1]}。`,
    alternate:
      '想象钟面，12 点到 3 点转过一个直角。转半圈有两个直角，一整圈有四个直角。再把每个直角对半折，就得到 45°。',
    mount(host) {
      const box = layer(host)
      const reads = angles.slice(1).map((a, i) => {
        const row = layer(box, 'fold')
        const graphic =
          a === 360
            ? dot([35, 34], 29, '#8adbd1')
            : sector([a === 180 ? 35 : 10, 50], a === 180 ? 31 : 47, 0, a, '#8adbd1')
        layer(row, 'fold-pic', svg(66, graphic, '第' + (i + 1) + '步的纸扇', 70))
        const get = numberField(row, a > angles[i] ? '展开' : '对折', '°')
        const pick = select(row, '第' + (i + 1) + '步角名', names)
        return () =>
          get() !== a
            ? `第 ${i + 1} 步是${a > angles[i] ? '展开，角度要加倍' : '对折，试着把上一个角平分'}。`
            : pick() !== kind(a)
              ? `第 ${i + 1} 步的角名再想想，和 90°、180° 比一比。`
              : true
      })
      const sum = layer(box, 'sum', `<b>${start} = </b>`)
      const x = numberField(sum, '', units[0]),
        y = numberField(sum, '=', units[1])
      return () => {
        for (const check of reads) {
          const msg = check()
          if (msg !== true) return msg
        }
        return (x() === goals[0] && y() === goals[1]) || '把每个小角的度数乘上你填的个数，能回到开头的大角吗？'
      }
    },
  }
}

const overlap: Maker = (v) => {
  const strip = v === 1,
    turn = v === 2
  const shape = strip ? '平行四边形' : '梯形'
  const why = strip ? '两组对边分别平行' : '只有一组对边平行'
  // At the two edges of the horizontal strip, use the exact intersections
  // of the diagonal lines. Rotation keeps labels upright and changes the bases.
  const corners: Point[] = strip
    ? [
        [100, 60],
        [174, 60],
        [210, 120],
        [136, 120],
      ]
    : [
        [115, 60],
        [165, 60],
        [210, 120],
        [85, 120],
      ]
  // Each long edge follows x = 64 + 0.6y or x = 138 + 0.6y. Join them perpendicularly.
  const across = 74 / (1 + 0.6 ** 2)
  const paper: Point[] = strip
    ? [
        [89.2, 42],
        [89.2 + across, 42 - 0.6 * across],
        [161.2 + across, 162 - 0.6 * across],
        [161.2, 162],
      ]
    : [
        [135, 20],
        [247.5, 170],
        [60, 170],
      ]
  // A triangle side goes from (135,20) to (247.5,170); the other has slope -2.
  const transform = ([x, y]: Point): Point => (turn ? [246 - y, x - 8] : [x, y])
  const outline = corners.map(transform)
  const cards = turn ? ['丁', '甲', '乙', '丙'] : ['甲', '乙', '丙', '丁']
  const pair = strip ? '甲和丙、乙和丁' : turn ? '丁和乙' : '甲和丙'
  return {
    title: '透光纸窗',
    prompt: `一张长方形纸和一张${strip ? '长方形' : '三角形'}纸交叉摆放。蓝绿色重叠区是什么图形？点亮所有有平行伙伴的边，再选出理由。`,
    strategy: '描出轮廓，再找平行边',
    hints: [
      '只看两张纸都盖住的区域，从一条边出发描一圈。',
      '长方形的两条对边平行。重叠区的另外两条边，延长后会相交吗？',
    ],
    steps: [
      '沿重叠区走一圈，能找到四条边。',
      `${pair}各自来自同一张长方形纸的一组对边，所以平行。`,
      `${strip ? '两组都符合，重叠区是平行四边形。' : '另外两条边延长后交在三角形的顶点，所以重叠区是梯形。'}`,
    ],
    alternate: strip
      ? '顺着两条斜边分别平移一把尺子，尺子方向不用变。两条横边也一样。'
      : '用两支笔沿着三角形的两条边走向共同的顶点，笔尖会碰到一起。只有长方形留下的那一组边始终一样远。',
    why: `重叠区是${shape}，因为${why}。`,
    mount(host) {
      const box = layer(host),
        fig = layer(box, 'fig')
      const sides = layer(box, 'tools')
      const on = new Set<number>()
      const buttons = cards.map((name, i) =>
        key(sides, '边' + name, () => {
          if (on.has(i)) on.delete(i)
          else on.add(i)
          paint()
        }),
      )
      function paint() {
        const rect: Point[] = [
          [35, 60],
          [285, 60],
          [285, 120],
          [35, 120],
        ]
        fig.innerHTML = svg(
          turn ? 295 : 180,
          poly(rect.map(transform), '#fed77a8c', gold) +
            poly(paper.map(transform), '#88c3ef66', blue) +
            poly(outline, '#76d7c4') +
            outline
              .map((a, i) => {
                const b = outline[(i + 1) % 4],
                  dx = b[0] - a[0],
                  dy = b[1] - a[1],
                  d = Math.hypot(dx, dy)
                const mid: Point = [(a[0] + b[0]) / 2 + (15 * dy) / d, (a[1] + b[1]) / 2 - (15 * dx) / d]
                return (
                  line(a, b, on.has(i) ? teal : ink, on.has(i) ? 6 : 2) +
                  dot(mid, 12, '#fff') +
                  word(mid, cards[i], 15)
                )
              })
              .join(''),
          '两张纸叠放，四条边用甲乙丙丁标记',
        )
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(on.has(i))))
      }
      paint()
      const labels = ['三角形', '梯形', '平行四边形', '长方形']
      const what = choices(box, labels)
      layer(box, 'caption', '我的理由')
      const reasons = ['四个角都是直角', '只有一组对边平行', '两组对边分别平行']
      const reason = choices(box, reasons)
      return () => {
        if (!cards.every((_, i) => on.has(i) === (strip || i % 2 === 0)))
          return '要选成对的边。看它们的方向一样吗，延长后会不会碰面？'
        if (labels[what()] !== shape) return '再看涂色区域，数数有几组对边平行。'
        return reasons[reason()] === why || '把你找到的平行边分组，哪句话说得最准确？'
      }
    },
  }
}

// Enumerate parallelograms along each pair of grid directions. With a convex
// trapezoid or hexagon, all grid segments between two of its nodes are present.
export function panes(v: number) {
  const rows = [
    [2, 3, 4],
    [3, 4],
    [3, 4, 3],
  ][v]
  const width = Math.max(...rows)
  const nodes: Point[] = rows.flatMap((n, y) => Array.from({ length: n }, (_, i): Point => [2 * i + width - n, y]))
  const vectors: Point[] = [
    [2, 0],
    [1, 1],
    [-1, 1],
  ]
  const at = ([x, y]: Point, [a, b]: Point, k = 1) => nodes.findIndex(([s, t]) => s === x + a * k && t === y + b * k)
  const edges: [number, number][] = []
  const shapes: { corners: number[]; family: number; size: number }[] = []
  nodes.forEach((node, n) => {
    for (const [i, d] of vectors.entries()) {
      const end = at(node, d)
      if (end >= 0) edges.push([n, end])
      for (let j = i + 1; j < vectors.length; j++) {
        for (let r = 1; r < width; r++)
          for (let c = 1; c < width; c++) {
            const a = at(node, d, r),
              b = at(node, vectors[j], c)
            if (a < 0 || b < 0) continue
            const t = at(nodes[a], vectors[j], c)
            if (t >= 0) shapes.push({ corners: [n, a, t, b], family: i + j - 1, size: r * c })
          }
      }
    }
  })
  return { nodes, edges, shapes }
}

const windows: Maker = (v) => {
  const { nodes, edges, shapes } = panes(v)
  const counts = [0, 1, 2].map((i) => shapes.filter((s) => s.family === i).length)
  const sizes = [1, 2, 3, 4].map((i) => shapes.filter((s) => s.size === i).length)
  const total = shapes.length
  const names = ['向右斜', '向左斜', '两边都斜']
  return {
    title: '寻宝花窗',
    prompt: '沿格子线找出所有平行四边形。点一对相对的角就能收集一个，遇到重叠的花窗，同一对角可以再点一次。',
    strategy: '按方向分组，每组从小到大',
    hints: [
      '先把横线当作底。从上往下看，找向右斜的，再找向左斜的。',
      v === 1
        ? '把两个相邻的花窗合起来看看，它们外面的大轮廓也是一扇窗。'
        : '把底边接长，或跨两层再找。最后别漏掉四条边都是斜线的菱形。',
    ],
    steps: [
      `把横线当作底，另两边向右斜，共 ${counts[0]} 个。记得把相邻小块拼起来。`,
      `斜边改朝另一边，又找到 ${counts[1]} 个。`,
      `${counts[2] ? '不选横线，两组斜线还围成 ' + counts[2] + ' 个菱形。' : '这里只有一层，不够围成四条边都倾斜的菱形。'}`,
      `把三类合起来，${counts.join('＋')}＝${total}（个）。`,
    ],
    alternate:
      '换成按大小数。' +
      sizes
        .map((n, i) => (n ? `由 ${2 * (i + 1)} 个小三角形拼成的有 ${n} 个` : ''))
        .filter(Boolean)
        .join('，') +
      '，加起来核对一次。',
    why: `按边的方向数，${counts.join('＋')}＝${total}（个）。同一个花窗换一对角也只计一次。`,
    mount(host) {
      const box = layer(host),
        fig = layer(box, 'grid')
      const height = nodes[nodes.length - 1][1] * 69 + 56
      const pos: Point[] = nodes.map(([x, y]) => [40 + x * 40, 28 + y * 69])
      const result = layer(box, 'caption', '点两个对角，试着点亮一扇窗。')
      const groups = layer(box, 'groups')
      const found = new Set<number>()
      let first = -1,
        current = -1
      const view = layer(fig, 'lattice')
      const buttons = pos.map(([x, y], i) => {
        const b = key(fig, String(i + 1), () => take(i), '格点 ' + (i + 1))
        b.style.left = (x / 320) * 100 + '%'
        b.style.top = (y / height) * 100 + '%'
        return b
      })
      const progress = counts.map((n, i) => (n > 0 ? layer(groups, 'group') : null))
      const show = () => {
        const shape = shapes[current]
        view.innerHTML = svg(
          height,
          (shape
            ? poly(
                shape.corners.map((i) => pos[i]),
                '#fbd97b',
                gold,
                6,
              )
            : '') + edges.map(([a, b]) => line(pos[a], pos[b], blue, 2)).join(''),
          '三角格花窗',
        )
        buttons.forEach((b, i) => {
          b.classList.toggle('dg-lit', !!shape?.corners.includes(i))
          b.setAttribute('aria-pressed', String(first === i))
        })
        progress.forEach((g, i) => {
          if (!g) return
          const members = [...found].filter((k) => shapes[k].family === i)
          g.innerHTML = `<span>${names[i]}</span><b>${members.length}</b>`
          members.forEach((k) => {
            const pts = shapes[k].corners.map((z) => pos[z])
            const minX = Math.min(...pts.map((p) => p[0])),
              minY = Math.min(...pts.map((p) => p[1]))
            const center: Point[] = pts.map(([x, y]) => [x - minX + 8, y - minY + 8])
            const pic = svg(
              8 + Math.max(...center.map((p) => p[1])),
              poly(center, '#62d2bd', teal, 7),
              '花窗',
              8 + Math.max(...center.map((p) => p[0])),
            )
            const b = key(
              g,
              pic,
              () => {
                first = -1
                current = k
                show()
                result.textContent = '这扇窗的四个角亮起来了。'
              },
              '回看花窗 ' + shapes[k].corners.map((z) => z + 1).join('、'),
            )
            b.classList.add('dg-stamp')
            b.setAttribute('aria-pressed', String(k === current))
          })
        })
      }
      function take(i: number) {
        if (first < 0 || first === i) {
          first = first === i ? -1 : i
          current = -1
          result.textContent = first < 0 ? '换个角试试。' : '再点对面的角。'
        } else {
          const a = first
          first = -1
          const hits = shapes
            .map((s, k) => {
              const p = s.corners.indexOf(a)
              return p !== -1 && s.corners[(p + 2) % 4] === i ? k : -1
            })
            .filter((k) => k !== -1)
          const next = hits.find((k) => !found.has(k))
          current = next ?? hits[0] ?? -1
          if (next === undefined)
            result.textContent = hits.length
              ? '这扇窗已经收集过啦，换一对角吧！'
              : '这两点当对角围不成平行四边形，试试别的方向。'
          else {
            found.add(next)
            const more = hits.some((k) => !found.has(k))
            result.textContent =
              found.size === total
                ? '所有花窗都亮了。加一加，各组一共多少个？'
                : more
                  ? '这里还能围成另一扇窗！再点一次相同的两点。'
                  : '点亮一扇' + names[shapes[next].family] + '的窗。点下方小图可以回看。'
          }
        }
        show()
      }
      show()
      const answer = numberField(box, '平行四边形共有', '个')
      return () => {
        if (found.size < total) {
          const missing = shapes.find((_, i) => !found.has(i))!
          return `还有${names[missing.family]}的窗，在 ${missing.corners[0] + 1} 号点附近找找看。`
        }
        return answer() === total || '按方向把下方收集的花窗数量加起来，别漏掉大窗。'
      }
    },
  }
}

const crease: Maker = (v) => {
  const first = [58, 47, 66][v],
    second = 180 - first * 2
  const reverse = v === 2
  const question = reverse ? 1 : 2
  const result = reverse ? first : second
  const rule = reverse ? `（180°－${second}°）÷2＝${first}°` : `180°－${first}°×2＝${second}°`
  return {
    title: '折痕里的秘密',
    prompt: `把长方形纸片的左端折起。已知 ∠${reverse ? 2 : 1}＝${reverse ? second : first}°，沿虚线找到折前的边，求 ∠${question}。`,
    strategy: '把折痕两边一样大的角找全',
    hints: [
      '原来的底边是一直线。点「还原纸片」，再把它折回来。',
      '虚线和折痕之间的角正好能盖住 ∠1。把平角分成这三个角。',
    ],
    steps: ['折痕两边能完全重合，虚线旁边的角等于 ∠1。', '所以 ∠1＋∠1＋∠2＝180°。', `∠${question}＝${rule}。`],
    alternate: `拿答案反过来拼。${first}°＋${first}°＋${second}°＝180°，正好铺满一条直线。`,
    why: `折痕把转过去的角分成两半，所以 ∠${question}＝${rule}。`,
    mount(host) {
      const box = layer(host),
        fig = layer(box, 'fig'),
        tools = layer(box, 'tools')
      const o: Point = [154, 163],
        len = 128,
        h = 44
      const crease = 180 - first
      const p = point(...o, h / Math.sin(first * radians), crease)
      const left: Point = [o[0] - len, o[1]],
        end = point(...o, len, second)
      const restore = () => poly([o, p, [left[0], left[1] - h], left], '#fff5cc', gold)
      const folded = () => poly([o, p, point(...end, h, second + 90), end], '#a8e4dc', teal)
      let open = false
      const toggle = key(tools, '还原纸片', () => {
        open = !open
        draw()
      })
      function draw() {
        fig.innerHTML = svg(
          184,
          poly([o, p, [301, 119], [301, 163]], '#daeaf9', blue) +
            (open ? restore() : folded()) +
            line(o, left, ink, 1.8, 'stroke-dasharray="5 5"') +
            line(o, p, teal, 3) +
            sector(o, 26, crease, 180, '#ffe1a0') +
            (open
              ? ''
              : sector(o, 26, second, crease, '#ffdf94') +
                sector(o, 26, 0, second, '#9ecef4') +
                word(point(...o, 15, second + first / 2), 1, 13) +
                word(point(...o, 15, second / 2), 2, 13)) +
            word([85, 134], '折痕', 14, teal) +
            line([104, 137], point(...o, 30, crease), teal, 1.3) +
            word([68, 174], '原来的底边', 12),
          open ? '折前的长方形' : '折过的纸片',
        )
        toggle.textContent = open ? '沿折痕折回' : '还原纸片'
      }
      draw()
      layer(box, 'caption', '虚线与折痕夹着的角等于哪一个角？')
      const which = choices(box, ['∠1', '∠2'])
      const input = numberField(box, `∠${question}＝`, '°')
      return () =>
        which() !== 0
          ? '想想纸片折过去，原来向左的底边会落在哪里。'
          : input() === result || '沿直线从左数到右，别漏掉和 ∠1 一样大的那个角。'
    },
  }
}

const grip: Maker = (v) => {
  const pairs = [
    [9, 2],
    [10, 3],
    [7, 5],
    [10, 5],
  ]
  const correct = [1, 0, 3][v]
  const [l, r] = pairs[correct]
  const spot = (h: number): Point => point(106, 106, 85, 90 - 30 * h)
  const wheel = (hands: number[], small: boolean) =>
    svg(
      212,
      dot([106, 106], 96, ink) +
        dot([106, 106], 90, '#85bac3') +
        dot([106, 106], 76, '#effcf9') +
        [
          [25, 106],
          [106, 188],
          [187, 106],
        ]
          .map((p) => line([106, 106], p as Point, ink, 13))
          .join('') +
        dot([106, 106], 29, ink) +
        dot([106, 106], 22, '#ffcf61') +
        word([106, 56], 12, 21) +
        Array.from({ length: 12 }, (_, i) => dot(spot(i + 1), small ? 4 : 5, 'white')).join('') +
        hands.map((h) => dot(spot(h), small ? 19 : 14, '#12263a')).join(''),
      '方向盘，正上方为 12 点',
      212,
    )
  return {
    title: '小司机找钟点',
    prompt: `方向盘正上方是 12 点。左手握在 ${l} 点钟方向，右手握在 ${r} 点钟方向。点大方向盘摆好双手，再选出对应的小图。黑点代表手。`,
    strategy: '以 12 点为起点，左右分开数',
    hints: [
      '方向盘就像钟面，右边正中是 3 点，左边正中是 9 点。',
      '从 12 点出发，左手往逆时针方向数，右手往顺时针方向数。',
    ],
    steps: [
      `左手从正上方逆时针走 12－${l}＝${12 - l} 格，到 ${l} 点。`,
      `右手从正上方顺时针走 ${r} 格，到 ${r} 点。`,
      `两个黑点同时符合的是图 ${String.fromCharCode(65 + correct)}。`,
    ],
    alternate: `用横向的辐条对照。左手${l === 9 ? '正对左边的辐条' : '比左边的辐条高一格'}，右手${['比右边的辐条高一格', '正对右边的辐条', '', '比右边的辐条低两格'][r - 2]}。`,
    why: `左手 ${l} 点、右手 ${r} 点，图 ${String.fromCharCode(65 + correct)} 的两个点都正确。`,
    mount(host) {
      const box = layer(host),
        dial = layer(box, 'dial', wheel([], false))
      let left = 0,
        right = 0
      const grips = Array.from({ length: 12 }, (_, i) => {
        const h = i + 1,
          [x, y] = spot(h)
        const b = key(
          dial,
          '',
          () => {
            if (h === 6 || h === 12) {
              status.textContent = '双手要分别放在方向盘左半边和右半边。'
              return
            }
            if (h < 6) right = h
            else left = h
            grips.forEach((btn, k) => btn.setAttribute('aria-pressed', String(k + 1 === left || k + 1 === right)))
            status.textContent = (left ? '左手已放好' : '点左手位置') + ' · ' + (right ? '右手已放好' : '点右手位置')
          },
          '钟面 ' + h + ' 点',
        )
        b.style.left = (x / 212) * 100 + '%'
        b.style.top = (y / 212) * 100 + '%'
        return b
      })
      const status = layer(box, 'caption', '在大方向盘边上各点一次，位置可以改。')
      const options = layer(box, 'wheels')
      const read = choices(
        options,
        pairs.map((p, i) => wheel(p, true) + String.fromCharCode(65 + i)),
      )
      return () =>
        left !== l
          ? '检查左手。从正上方往左数，第一格是 11 点。'
          : right !== r
            ? '检查右手。先找到 3 点正右方。'
            : read() === correct || '对照你摆的两只手，和哪一幅小图完全一致？'
    },
  }
}

const compare: Maker = (v) => {
  const angle = [54, 38, 32][v],
    common = 90 - angle
  return {
    title: '直角拼图',
    prompt: [
      '两个长方形如图拼在一起。试着转动蓝色纸片，∠1 和 ∠2 哪个更大？',
      `两个长方形重叠，两个直角公共的部分是 ${common}°。∠1 和 ∠2 各是多少度？`,
      `两个长方形重叠，∠1 是 ${angle}°。找出公共角和 ∠2 的度数。`,
    ][v],
    strategy: '两个直角减去同一块',
    hints: [
      '从共同的顶点出发，沿每个长方形的两条邻边找一个直角。',
      '两个直角都等于 90°，去掉相同的公共部分，还会有大小之分吗？',
    ],
    steps: [
      '蓝纸片的直角＝∠1＋公共角。',
      '黄纸片的直角＝公共角＋∠2。',
      v === 0
        ? '两个 90° 都去掉公共角，剩下的 ∠1＝∠2。'
        : v === 1
          ? `∠1＝∠2＝90°－${common}°＝${angle}°。`
          : `公共角＝90°－${angle}°＝${common}°，∠2＝90°－${common}°＝${angle}°。`,
    ],
    alternate: '想象把 ∠1 连同它的两条边顺时针转四分之一圈。两条边分别和 ∠2 的两条边重合，角的大小没变。',
    why: v === 0 ? '两个直角都减去同一个公共角，∠1＝∠2，选 A。' : `公共角是 ${common}°，两个外侧的角都是 ${angle}°。`,
    mount(host) {
      const box = layer(host),
        fig = layer(box, 'fig'),
        tools = layer(box, 'tools')
      const o: Point = [94, 100]
      let a = angle,
        lit = v > 0
      const paint = () => {
        const top = point(...o, 91, a),
          bottom = point(...o, 134, a - 90)
        fig.innerHTML = svg(
          244,
          poly([o, [174, 100], [174, 234], [94, 234]], '#ffe3a6', gold) +
            poly([o, top, point(...top, 134, a - 90), bottom], '#9cdafb9c', blue) +
            sector(o, 40, 0, a, '#d3efff') +
            sector(o, 40, -90, a - 90, '#ffcb77') +
            (lit
              ? sector(o, 40, a - 90, 0, '#79d5b7') +
                line(point(...o, 42, (a - 90) / 2), [221, 124], teal, 1.7) +
                word([257, 124], '公共角', 15, teal)
              : '') +
            word(point(...o, 26, a / 2), '1') +
            word(point(...o, 26, -90 + a / 2), '2') +
            dot(o),
          '两个直角的公共部分',
        )
      }
      paint()
      const mark = key(tools, lit ? '藏起公共角' : '找公共角', () => {
        lit = !lit
        paint()
        mark.textContent = lit ? '藏起公共角' : '找公共角'
      })
      if (v === 0) {
        key(tools, '转动蓝纸片', () => {
          a = a === 54 ? 35 : a === 35 ? 68 : 54
          paint()
        })
        const answer = choices(box, ['A　∠1＝∠2', 'B　∠1＞∠2', 'C　∠1＜∠2', 'D　无法确定'])
        return () => answer() === 0 || '两张纸在顶点处各有一个直角，比较它们分别去掉了哪一块。'
      }
      const x = numberField(box, v === 1 ? '∠1' : '公共角', '°'),
        y = numberField(box, '∠2', '°')
      return () =>
        x() !== (v === 1 ? angle : common)
          ? '∠1 和公共角刚好拼成一个直角。'
          : y() === angle || '再看黄纸片的直角，减掉公共角还剩多少度？'
    },
  }
}

const cut: Maker = (v) => {
  const perimeter = [28, 40, 48][v],
    extra = [16, 24, 26][v]
  const options = [
    [16, 18, 20, 22],
    [32, 38, 44, 28],
    [25, 37, 50, 74],
  ][v]
  const answer = (perimeter + extra) / 2
  const index = options.indexOf(answer)
  const length = extra / 2,
    side = perimeter / 4
  const shift = (60 * Math.sqrt(length ** 2 - side ** 2)) / side
  return {
    title: '剪出两块梯形',
    prompt: `把周长 ${perimeter} 厘米的正方形剪成两个完全相同的直角梯形，周长之和比原来增加了 ${extra} 厘米。剪一剪，算出一个梯形的周长。`,
    strategy: '新周长先合再分',
    hints: ['剪开后，原来正方形外圈的四条边都还在吗？', '两个梯形一样大。先把增加的周长加回原周长，再平分给它们。'],
    steps: [
      `剪开会多出两条一样长的边，每条长 ${extra}÷2＝${length}（厘米）。`,
      `两个梯形的周长之和是 ${perimeter}＋${extra}＝${perimeter + extra}（厘米）。`,
      `每个梯形的周长是 ${perimeter + extra}÷2＝${answer}（厘米），选 ${String.fromCharCode(index + 65)}。`,
    ],
    alternate: `沿着一个梯形走一圈。分到原来外圈的一半 ${perimeter}÷2＝${perimeter / 2} 厘米，再走一条剪口 ${extra}÷2＝${length} 厘米，合起来也是 ${answer} 厘米。`,
    why: `两个相同的梯形平分新周长，（${perimeter}＋${extra}）÷2＝${answer}（厘米）。`,
    mount(host) {
      const box = layer(host),
        fig = layer(box, 'fig'),
        tools = layer(box, 'tools')
      let open = false
      const draw = () => {
        const part = (flip: boolean) => {
          const a: Point = [160 - shift, 18],
            b: Point = [160 + shift, 138]
          return `<g transform="rotate(${flip ? 180 : 0} 160 78) translate(${open ? -34 : 0} 0)">${poly([[100, 18], a, b, [100, 138]], flip ? '#cae5ff' : '#c7eedc')}${line(a, b, open ? gold : ink, open ? 5 : 2, open ? '' : 'stroke-dasharray="4 4"')}</g>`
        }
        fig.innerHTML = svg(
          168,
          part(false) + part(true) + word([160, 155], open ? '橙色是增加的两条边' : '沿虚线剪开', 14),
          open ? '两条等长剪口' : '正方形和斜剪口',
        )
      }
      draw()
      const cutButton = key(tools, '沿虚线剪开', () => {
        open = !open
        draw()
        cutButton.textContent = open ? '拼回正方形' : '沿虚线剪开'
      })
      const x = numberField(box, '一条剪口长', '厘米')
      layer(box, 'caption', '选出一个梯形的周长（厘米）')
      const answerIndex = choices(
        box,
        options.map((z, i) => `${String.fromCharCode(i + 65)} · ${z}`),
      )
      return () =>
        x() !== length
          ? '一刀剪出了两条边。增加的长度要让两条边平分。'
          : answerIndex() === index || '新周长包括原来的外圈和两条剪口，两个梯形平分这个总数。'
    },
  }
}

// Both construction tools share keyboard, fine-step and direct-touch input.
function slider(
  host: HTMLElement,
  label: string,
  low: number,
  high: number,
  initial: number,
  paint: (n: number) => void,
) {
  let touched = false
  const row = layer(host, 'adjust')
  key(row, '−', () => set(input.valueAsNumber - 1), label + '减一')
  const input = document.createElement('input')
  input.type = 'range'
  input.min = String(low)
  input.max = String(high)
  input.step = '1'
  input.value = String(initial)
  input.setAttribute('aria-label', label)
  row.append(input)
  key(row, '＋', () => set(input.valueAsNumber + 1), label + '加一')
  function set(value: number) {
    touched = true
    input.value = String(Math.max(low, Math.min(high, Math.round(value))))
    paint(input.valueAsNumber)
  }
  input.oninput = () => set(input.valueAsNumber)
  paint(initial)
  return { set, get: () => (touched ? input.valueAsNumber : NaN) }
}

function tapDiagram(host: HTMLElement, move: (x: number, y: number) => void) {
  host.classList.add('dg-draw')
  const update = (e: PointerEvent) => {
    const m = host.querySelector('svg')?.getScreenCTM()
    if (!m) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    move(p.x, p.y)
  }
  host.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return
    host.setPointerCapture(e.pointerId)
    update(e)
  }
  host.onpointermove = (e) => {
    if (host.hasPointerCapture(e.pointerId)) update(e)
  }
}

const center: Point = [160, 153]
const marks = Array.from({ length: 37 }, (_, i) => {
  const a = i * 5
  const tick = line(
    point(...center, 137, a),
    point(...center, i % 2 === 0 ? 123 : 130, a),
    blue,
    i % 2 === 0 ? 1.8 : 1,
  )
  if (a % 20 !== 0 && a !== 90) return tick
  const p = point(...center, a === 90 ? 91 : 106, a)
  if (a === 0 || a === 180) p[1] += 12
  return tick + '<g stroke="#e7f6fc" stroke-width="4" paint-order="stroke">' + word(p, a, 14) + '</g>'
}).join('')
function ruler(angle: number, draw: boolean) {
  return svg(
    182,
    sector(center, 137, 0, 180, '#e7f6fc') +
      sector(center, 40, 0, angle, draw ? '#b5edcd' : '#ffdb8c') +
      line(center, [312, 153], teal, 3) +
      line(center, point(...center, 145, angle), draw ? teal : gold, 3.5) +
      marks +
      dot(center) +
      dot(point(...center, 145, angle), draw ? 5 : 3, draw ? teal : gold) +
      word([160, 170], draw ? 'A' : '顶点', 13) +
      (!draw ? word(point(...center, 25, angle / 2), '1') : ''),
    draw ? '以 A 为顶点移动绿色射线' : '量角器的 0 刻度在右侧，橙色边指向待测刻度',
  )
}

const protractor: Maker = (v) => {
  const measured = [50, 65, 120][v],
    change = [90, 90, -45][v],
    target = measured + change
  const request = change > 0 ? '大 90°' : '小 45°'
  const calc = `${measured}°${change > 0 ? '＋90°' : '－45°'}＝${target}°`
  return {
    title: '灯塔量角师',
    prompt: `量出 ∠1 的度数。再以 A 为顶点，画一个比 ∠1 ${request}的角。点量角器、拖滑块或按加减键都能转动画笔。`,
    strategy: '中心对顶点，先认 0 刻度',
    hints: [
      '横着的边指向右边的 0，从这里向上数，每个小刻度是 5°。',
      '读出橙色边的度数，按题意加减。把第二把尺上的绿色射线转到目标刻度。',
    ],
    steps: [
      `量角器的中心与顶点重合，从右边的 0 刻度起，橙色边指向 ${measured}°。`,
      `目标角的度数为 ${calc}。`,
      `从 A 向右画一条射线，再从 A 连向 ${target}° 的刻度，画出另一条射线。`,
    ],
    alternate: `用 90° 刻度检查画出来的角。它应该比直角${target > 90 ? '大' : '小'} ${Math.abs(target - 90)}°。如果看错了读数的方向，锐角和钝角就可能弄反。`,
    why: `∠1＝${measured}°，新角为 ${calc}。顶点必须落在 A 点。`,
    mount(host) {
      const box = layer(host, 'rulers')
      const read = layer(box),
        draw = layer(box)
      layer(read, 'caption', '① 量一量 · 每小格 5°')
      layer(read, 'fig', ruler(measured, false))
      const value = numberField(read, '∠1', '°')
      layer(draw, 'caption', '② 画一画 · 从 A 点出发')
      const tool = layer(draw, 'fig'),
        label = layer(draw, 'caption')
      const s = slider(draw, '转动射线', 0, 180, 20, (n) => {
        tool.innerHTML = ruler(n, true)
        label.textContent = `已画出 ${n}°`
      })
      tapDiagram(tool, (x, y) => {
        const dx = x - center[0],
          dy = center[1] - y
        if (Math.hypot(dx, dy) > 20) s.set(Math.round(Math.atan2(Math.max(0, dy), dx) / radians / 5) * 5)
      })
      return () => {
        if (value() !== measured)
          return value() === 180 - measured
            ? '是不是从左边开始读了？看横边指向哪一端的 0。'
            : '先检查 ∠1 的度数，两条长刻度之间相差 10°。'
        if (!Number.isFinite(s.get())) return '量好了，还要在第二把量角器上动手画一个角。'
        return s.get() === target || `要比 ∠1 ${request}，现在画出的角还要${s.get() < target ? '增大' : '减小'}一点。`
      }
    },
  }
}

const roads: Maker = (v) => {
  const flat = v === 1
  const target = flat ? '文明路' : '团结路'
  const names = ['民主路', '富强路', '团结路', '文明路']
  const a = flat ? 2 : 0,
    b = flat ? 1 : 3
  const mirror = v === 2
  const from: Point = v === 2 ? [92, 214] : [62, 200]
  const answer = flat ? from[0] : (from[0] + from[1] - 12) / 2
  const project = ([x, y]: Point): Point => [mirror ? 320 - x : x, y]
  const origin = project(from)
  const station = mirror ? 320 - answer : answer
  return {
    title: '新区通车啦',
    prompt: `找出两组平行的道路，再从和谐新区向${target}修一条最短的水泥路。点目标道路选终点，滑动或按加减键微调。`,
    strategy: '同向找平行，最短作垂线',
    hints: ['把图中的四条路分成横着和斜着两组。', '让新路和目标道路交成直角。试着把终点左右挪动，观察新路的长短。'],
    steps: [
      `和${names[a]}平行的是${names[(a + 2) % 4]}，和${names[b]}平行的是${names[(b + 2) % 4]}。`,
      `让三角尺的一条直角边贴紧${target}，沿着这条路滑动尺子。`,
      '当另一条直角边经过和谐新区时，沿着这条边连到路上。垂直线段最短。',
    ],
    alternate: `把${target}想成一条河岸。向岸边垂直走，路程最短。斜着走就要走得更远。把尺子的直角顶点移到交点，检查两条直角边是否贴住两条路。`,
    why: `团结路和民主路平行，文明路和富强路平行。新区到${target}的垂直线段最短。`,
    mount(host) {
      const box = layer(host),
        map = layer(box, 'fig')
      const adjust = layer(box, 'road-tools'),
        info = layer(box, 'caption')
      const road = (name: string, p: Point, q: Point, t: Point, rotate = 0) => {
        const color = name === target ? blue : '#728a9f'
        return (
          line(project(p), project(q), color, 11) +
          line(project(p), project(q), '#fff', 1.5, 'stroke-dasharray="5 5"') +
          word(project(t), name, 15, color, mirror ? -rotate : rotate)
        )
      }
      const streets =
        road('富强路', [10, 64], [310, 64], [250, 46]) +
        road('文明路', [10, 116], [310, 116], [52, 133]) +
        road('民主路', [105, 22], [293, 210], [160, 32], 45) +
        road('团结路', [20, 32], [216, 228], [206, 192], 45)
      function draw(x: number) {
        const px = mirror ? 320 - x : x
        const end = project([px, flat ? 116 : px + 12])
        const match = x === station
        const right = flat
          ? [
              [x + 14, 116],
              [x + 14, 130],
              [x, 130],
            ]
          : [
              [answer + 10, answer + 22],
              [answer, answer + 32],
              [answer - 10, answer + 22],
            ].map((p) => project(p as Point))
        map.innerHTML = svg(
          245,
          streets +
            line(origin, end, match ? teal : gold, 5) +
            dot(origin, 7, ink) +
            dot(end, 7, match ? teal : gold) +
            dot(end, 3, 'white') +
            word(project([from[0], from[1] + 20]), '和谐新区', 15) +
            (match ? `<polyline points="${right.join(' ')}" stroke="${teal}" stroke-width="3" fill="none"/>` : ''),
          `四条路，彩色线段从和谐新区连向${target}`,
        )
        const d = Math.hypot(end[0] - origin[0], end[1] - origin[1])
        info.innerHTML = `<span class="dg-track"><i style="width:${Math.min(100, (100 * d) / 247)}%"></i></span>${match ? '形成直角，通车！' : '新路长度 · 试试再短一点'}`
      }
      const s = slider(
        adjust,
        '移动新路终点',
        flat ? 10 : mirror ? 104 : 20,
        flat ? 310 : mirror ? 300 : 216,
        mirror ? 126 : 190,
        draw,
      )
      tapDiagram(map, (x, y) => {
        // Register the endpoint only on or near the target road.
        const dx = mirror ? 320 - x : x
        if (Math.abs(flat ? y - 116 : (y - dx - 12) / Math.SQRT2) > 24) return
        const pos = flat ? x : dx + y - 12
        const k = flat ? pos : mirror ? 320 - pos / 2 : pos / 2
        s.set(Math.abs(k - station) < 4 ? station : k)
      })
      const rows = [a, b].map((i) => {
        const row = layer(box, 'select', `<span>与${names[i]}平行</span>`)
        const other = names.filter((n) => n !== names[i])
        const value = select(row, '与' + names[i] + '平行的路', other)
        return () => other[value()] === names[(i + 2) % 4]
      })
      return () => {
        if (!rows[0]()) return '看两条斜路，它们朝哪个方向延伸？'
        if (!rows[1]()) return '再找一条和它方向一样的横路。'
        if (s.get() !== station)
          return `${!Number.isFinite(s.get()) ? '点一下目标道路' : s.get() < station ? '把终点向右移' : '把终点向左移'}，直到出现直角标记。`
        return true
      }
    },
  }
}

export const geometry: Record<string, Maker> = {
  f2: folds,
  f6: overlap,
  f9: windows,
  f10: crease,
  c3: grip,
  c4: compare,
  c6: cut,
  d1: protractor,
  d2: roads,
}
