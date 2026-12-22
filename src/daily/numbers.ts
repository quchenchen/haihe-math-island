import { readAmount } from '../jobs/bank.ts'
import { choices, numberField } from '../jobs/types.ts'
import type { Maker, Puzzle } from './types.ts'

function box(parent: HTMLElement, cls: string, content = '') {
  const el = document.createElement('div')
  el.className = 'dn-' + cls
  el.innerHTML = content
  parent.append(el)
  return el
}

function button(parent: HTMLElement, title: string, click: () => void) {
  const el = document.createElement('button')
  el.type = 'button'
  el.textContent = title
  el.onclick = click
  parent.append(el)
  return el
}

const bands = (n: number) => String(n).replace(/\B(?=(\d{4})+(?!\d))/g, ' ')
const letters = ['A', 'B', 'C', 'D']
function pick(host: HTMLElement, items: string[], letter = true) {
  return choices(
    box(host, 'pick'),
    items.map((t, i) => (letter ? letters[i] + '. ' + t : t)),
  )
}

const mars: Maker = (v) => {
  const [n, flight] = [
    [400000000, 470000000],
    [620000000, 641000000],
    [305000000, 350000000],
  ][v]
  const want = Math.round(flight / 100000000)
  const tenMillion = Math.floor(flight / 10000000) % 10
  const midpoint = Math.floor(flight / 100000000) * 10000 + 5000
  const names = [
    ['四千万', '四亿', '四十亿', '四百万'],
    ['六亿零二十万', '六千二百万', '六亿二千万', '六亿零二百万'],
    ['三亿零五百万', '三亿五千万', '三千零五十万', '三亿零五十万'],
  ][v]
  return {
    title: '火星电台的两份报告',
    prompt:
      v === 0
        ? '火星离地球最远可达 400000000 多千米。帮奇奇读出 400000000，再改写成用“万”作单位的数。“天问一号”总飞行里程 470000000 千米，约是几亿千米？'
        : '模拟航行记录里，先读出 ' + n + ' 并改写成用“万”作单位的数。再把总航程 ' + flight + ' 千米四舍五入到亿位。',
    strategy: '四位分级，分清等号与约等号',
    hints: [
      '先从右往左，每四位圈成一级。最右一组是个级。',
      '改写成万，拿走末尾四个 0。求整亿的近似数，只看紧贴亿位右边的那一位。',
    ],
    steps: [
      bands(n) + ' 从左往右是亿级、万级、个级。读作' + readAmount(n) + '。',
      n + ' ÷ 10000 = ' + n / 10000 + '，所以原数正好是 ' + n / 10000 + ' 万。',
      bands(flight) +
        ' 的千万位是 ' +
        tenMillion +
        (tenMillion >= 5 ? '，满 5，亿位加 1' : '，小于 5，亿位不变') +
        '，约是 ' +
        want +
        ' 亿。',
    ],
    why: '改写只换了单位，大小不变。取近似数时，才要看下一位来决定是否进一。',
    alternate:
      '画数轴也行。相邻两个整亿之间的中点是 ' +
      midpoint +
      ' 万。' +
      flight / 10000 +
      ' 万' +
      (flight / 10000 === midpoint
        ? '恰好在中点，按四舍五入取大的整亿。'
        : flight / 10000 > midpoint
          ? '在中点右边，更靠近较大的整亿。'
          : '在中点左边，更靠近较小的整亿。'),
    mount(host) {
      const board = box(host, 'sky')
      const tape = box(board, 'tape')
      let grouped = false
      const paint = () => {
        tape.innerHTML = [n, flight]
          .map(
            (num, i) =>
              '<div><small>' +
              (i ? '航程' : '距离') +
              '</small>' +
              (grouped
                ? bands(num)
                    .split(' ')
                    .map((t, j) => '<b>' + t + '<small>' + ['亿级', '万级', '个级'][j] + '</small></b>')
                    .join('')
                : '<b>' + num + '</b>') +
              '</div>',
          )
          .join('')
      }
      const toggle = button(board, '按四位分组', () => {
        grouped = !grouped
        toggle.textContent = grouped ? '合起来看' : '按四位分组'
        paint()
      })
      paint()
      const read = pick(host, names, false)
      const exact = numberField(host, '距离改写为', '万')
      const approx = numberField(host, '航程约为', '亿千米')
      return () => {
        if (read() < 0) return '先为第一条记录选一个读法。'
        if (names[read()] !== readAmount(n)) return '看看亿级有几位，万级中间有没有跳过空位。可以点“按四位分组”。'
        if (exact() !== n / 10000) return '换成万以后，把你写的数乘 10000，能回到原数吗？'
        if (approx() !== want) return '第二条要取整亿。找到千万位，和 5 比一比。'
        return true
      }
    },
  }
}

const order: Maker = (v) => {
  const entries = [
    ['470000000', '55000000', '400000000', '19000万'],
    ['92000000', '103000000', '8300万', '70000000'],
    ['102000000', '9900万', '10300万', '100200000'],
  ][v]
  const value = (s: string) => (s.endsWith('万') ? parseInt(s) * 10000 : Number(s))
  const sorted = entries.slice().sort((a, b) => value(a) - value(b))
  return {
    title: '给探测器排航标',
    prompt: v
      ? '四个航标都记着距离。按从小到大的顺序点选，把它们送上轨道。'
      : '地球与火星最近约 55000000 千米，最远可达 400000000 多千米。探测器抵达火星附近时离地球约 19000 万千米，总航程 470000000 千米。按从小到大的顺序点选四个数。',
    strategy: '统一成万再排序',
    hints: [
      '带“万”的卡片要特别留意。写着万的数，末尾还藏着四个 0。',
      '把另几张卡片的末尾各去掉四个 0，大家都用“万”来比。',
    ],
    steps: [
      '统一成万。' +
        entries
          .map((s) => s + '＝' + value(s) / 10000 + '万')
          .filter((_, i) => !entries[i].includes('万'))
          .join('，') +
        '。',
      '先比较位数，再从最高位逐位比。' + sorted.map((s) => value(s) / 10000).join(' ＜ ') + '。',
      '放回原来的写法，' + sorted.join(' ＜ ') + '。',
    ],
    why: '数字后面还有“万”时，不能直接数写了几位。先让四个数用同一个单位。',
    alternate:
      '也可以全部展开。' + sorted.map((s) => bands(value(s))).join(' ＜ ') + '。先比亿级，亿级相同再比万级。',
    mount(host) {
      const route = box(host, 'route')
      const tray = box(host, 'tray')
      const actions = box(host, 'actions')
      const picked: string[] = []
      const keys = entries.map((s) =>
        button(tray, s, () => {
          picked.push(s)
          draw()
        }),
      )
      const undo = button(actions, '撤回一个', () => {
        picked.pop()
        draw()
      })
      const draw = () => {
        route.innerHTML = Array.from(
          { length: 4 },
          (_, i) => '<span><small>' + (i + 1) + '</small>' + (picked[i] ?? '待入轨') + '</span>',
        ).join('<i>＜</i>')
        keys.forEach((key, i) => (key.disabled = picked.includes(entries[i])))
        undo.disabled = !picked.length
      }
      draw()
      return () => {
        if (picked.length < 4) return '还剩 ' + (4 - picked.length) + ' 个航标没有入轨。'
        const j = picked.findIndex((s, i) => i > 0 && value(picked[i - 1]) > value(s))
        if (j >= 0) return '再比一比第 ' + j + ' 和第 ' + (j + 1) + ' 个数。把它们都换成万再试试。'
        return true
      }
    },
  }
}

type Pair = [string, string, number, number, string]
const comparisons: Pair[][] = [
  [
    ['62万', '620001', 620000, 620001, '62万是 620000，右边比它大 1。'],
    ['4999999', '510000', 4999999, 510000, '左边有七位，右边只有六位。位数不同时，先别盯着开头的 4 和 5。'],
    ['2直角', '1周角', 180, 360, '两个直角拼成 180°，绕一周是 360°。'],
  ],
  [
    ['83万', '829999', 830000, 829999, '83万是 830000，右边比它少 1。'],
    ['799999', '7100000', 799999, 7100000, '左边六位，右边七位，先看位数就能比较。'],
    ['2平角', '1周角', 360, 360, '一个平角是 180°，两个正好转一周。'],
  ],
  [
    ['105万', '1050000', 1050000, 1050000, '105 后面添四个 0，正好得到 1050000。'],
    ['4100001', '4099999', 4100001, 4099999, '位数一样，百万位也相同，接着比十万位的 1 和 0。'],
    ['3直角', '1平角', 270, 180, '3 个 90° 是 270°，比 180° 多 90°。'],
  ],
]
const products = [
  [
    [420, 60, 42, 600],
    [400, 20, 395, 19],
    [240, 36, 480, 18],
  ],
  [
    [85, 300, 850, 30],
    [295, 18, 300, 20],
    [160, 44, 320, 21],
  ],
  [
    [54, 800, 540, 81],
    [602, 32, 598, 31],
    [360, 28, 180, 56],
  ],
]
function compare(v: number, multiply: boolean): Puzzle {
  const rows: Pair[] = multiply
    ? products[v].map(([a, b, c, d], i) => [
        a + '×' + b,
        c + '×' + d,
        a * b,
        c * d,
        i === 1
          ? (a > c ? '左' : '右') + '边两个因数都更大，积也更大。'
          : i === 0
            ? [
                '把左边的 420 除以 10，60 乘 10，积不变。',
                '把左边的 85 乘 10，300 除以 10，积不变。',
                '把左边改成 540×80，再比 80 和 81。',
              ][v]
            : [
                '把左边的 240 加倍，36 减半，就变成了右边。',
                '把左边改成 320×22，22 比 21 大 1。',
                '把左边的 360 减半，28 加倍，积不变。',
              ][v],
      ])
    : comparisons[v]
  const signs = ['＜', '＝', '＞']
  const expected = rows.map(([, , a, b]) => Math.sign(a - b) + 1)
  return {
    title: multiply ? '不用算完的天平' : '三扇比较门',
    prompt: multiply
      ? '给三组乘法选符号。试试只看两个因数怎样变化，就找出积大的那边。'
      : '每扇门都少一个比较符号。先看清单位和位数，再给它装上合适的符号。',
    strategy: multiply ? '把一个因数变成相同的数' : '统一单位，先比位数',
    hints: multiply
      ? [
          '两个因数都变大，积会怎样？一个变大一个变小呢？',
          '把一个因数乘 2，同时把另一个除以 2，积不变。先把两边的第一个因数调成一样试试。',
        ]
      : ['“万”要换成一万个一。比较自然数时，先看有几位。', '用直角作尺子。平角是两个直角，周角是四个直角。'],
    steps: rows.map(([l, r, , , reason], i) => l + ' ' + signs[expected[i]] + ' ' + r + '。' + reason),
    why: multiply
      ? '一个因数变大、另一个变小时，要看倍数是否正好抵消。'
      : '比较的两个量要先用同一种单位表示，角也可以先换成度数。',
    alternate: multiply
      ? '直接算出两边作检查。' + rows.map(([, , a, b], i) => a + signs[expected[i]] + b).join('，') + '。'
      : '用差来检查。前两组的两个数分别相差 ' +
        Math.abs(rows[0][2] - rows[0][3]) +
        '、' +
        Math.abs(rows[1][2] - rows[1][3]) +
        '。最后一组相差 ' +
        Math.abs(rows[2][2] - rows[2][3]) +
        '°。',
    mount(host) {
      const selected = rows.map(([left, right], i) => {
        const row = box(host, 'compare')
        const rail = box(row, 'rail', '<b>' + left + '</b><strong>？</strong><b>' + right + '</b>')
        const read = pick(row, signs, false)
        row.querySelectorAll('button').forEach((b, j) => {
          b.setAttribute('aria-label', '第' + (i + 1) + '组' + ['小于', '等于', '大于'][j])
          b.addEventListener('click', () => {
            rail.querySelector('strong')!.textContent = signs[j]
          })
        })
        return read
      })
      return () => {
        const j = selected.findIndex((get, i) => get() !== expected[i])
        if (j < 0) return true
        if (selected[j]() < 0) return '第 ' + (j + 1) + ' 组还没有选符号。'
        return (
          '再看第 ' +
          (j + 1) +
          ' 组。' +
          (multiply
            ? [
                '先把一个因数扩大或缩小到对面的数，再看另一个因数。',
                '两个因数是不是都朝同一个方向变了？',
                '先试试一个因数加倍、另一个减半。',
              ][j]
            : ['把“万”换成四个 0，别数漏了。', '先比两边各有几位，位数相同再从左往右看。', '把两边都换成度数再比。'][
                j
              ])
        )
      }
    },
  }
}

const pattern: Maker = (v) => {
  const [p, q] = [
    [6, 9],
    [5, 8],
    [8, 3],
  ][v]
  const base = 15873
  const first = p * 7,
    target = 111111 * q
  return {
    title: '六位数密码机',
    prompt: '观察前三行，补齐最后两行。先猜出积和乘数，再用计算器核对这两行。',
    strategy: '把第一行当作一份',
    hints: [
      '同一个 15873 乘 7 得 111111。乘数是几个 7，积就是几份 111111。',
      '把 ' + first + ' 除以 7 看有几份。再看 ' + target + ' 里藏了几个 111111。',
    ],
    steps: [
      '15873×7＝111111。14 是 7 的 2 倍，28 是 7 的 4 倍，积也跟着变成 2 倍、4 倍。',
      first + '÷7＝' + p + '，所以 15873×' + first + '＝111111×' + p + '＝' + 111111 * p + '。',
      target + ' 含有 ' + q + ' 份 111111，乘数就应是 7×' + q + '＝' + 7 * q + '。',
    ],
    why: '一个因数不变，另一个因数乘几，积也乘几。反过来还能根据积找因数。',
    alternate:
      '把大乘数拆开验算。' +
      first +
      '＝28＋' +
      (first - 28) +
      '，两份积 ' +
      444444 +
      '＋' +
      (first - 28) * base +
      '＝' +
      first * base +
      '。再用 ' +
      target +
      '÷15873 检查第二个乘数。',
    mount(host) {
      const record = box(host, 'code')
      for (const k of [1, 2, 4])
        box(
          record,
          'example',
          '<span>15873 × <b>' + 7 * k + '</b></span><i>＝</i><strong>' + 111111 * k + '</strong>',
        )
      const result = numberField(record, '15873 × ' + first + ' ＝')
      const factor = numberField(record, '15873 ×', '＝ ' + target)
      const calc = box(host, 'calc')
      const line = box(calc, 'screen', '核对两行算式')
      let checked = false
      button(calc, '计算器验证', () => {
        if (
          !Number.isFinite(result()) ||
          result() > 999999 ||
          result() < 1 ||
          !Number.isFinite(factor()) ||
          factor() > 999 ||
          factor() < 1
        ) {
          line.textContent = '先写好六位以内的积和三位以内的乘数，都要大于 0。'
          return
        }
        checked = true
        const guess = result()
        line.innerHTML =
          '<div>' +
          guess +
          '÷15873＝' +
          Math.floor(guess / base) +
          (guess % base ? ' 余 ' + (guess % base) : '') +
          '</div><div>15873×' +
          factor() +
          '＝' +
          base * factor() +
          '</div>'
      })
      record.addEventListener('input', () => {
        checked = false
        line.textContent = '修改后再验证两行'
      })
      return () => {
        if (result() !== base * first) return '第四行的乘数是几个 7？积里就要排满六个这样的数字。'
        if (factor() !== q * 7) return '最后一行要填的是乘数。用 7 乘积里重复出现的那个数字。'
        return checked || '还差验证这一步。按“计算器验证”，看看第四行能不能除回原来的乘数，最后一行的积是否正确。'
      }
    },
  }
}

const places: Maker = (v) => {
  const n = [30469000, 63025710, 38600250][v]
  const units = ['千万', '百万', '十万', '万', '千', '百', '十', '个']
  const options = ['千', '万', '十万', '千万']
  const idx = String(n).indexOf('6')
  const value = 6 * 10 ** (7 - idx)
  const digit = units[idx]
  return {
    title: '数字 6 坐在哪一站',
    prompt: '在 ' + n + ' 这个数中，“6”表示什么？选好计数单位，再把 6 表示的数值写出来。',
    strategy: '从右往左给数位编号',
    hints: ['个位在最右边。先数出右边的四位，圈好个级。', '从右往左，第五位是万位。找到 6 后，再看它右边有几格。'],
    steps: [
      '从个位开始往左数，6 在第 ' + (8 - idx) + ' 位，是' + digit + '位。',
      '一个' + digit + '是 ' + 10 ** (7 - idx) + '，所以 6 表示 6 个' + digit + '，即 ' + value + '。',
    ],
    why: '同一个数字站在不同的数位上，表示的大小就不同。向左移一位，计数单位就大十倍。',
    alternate:
      '把 6 以外的数字都改成 0，得到 ' + String(n).replace(/[^6]/g, '0') + '。去掉最前面的 0，就能检查数值。',
    mount(host) {
      const panel = box(host, 'digit-board')
      box(
        panel,
        'digit-line',
        String(n)
          .split('')
          .map(
            (d, i) =>
              '<span' + (d === '6' ? ' class="dn-mark"' : '') + '>' + d + '<small>' + (8 - i) + '</small></span>',
          )
          .join(''),
      )
      box(panel, 'caption', '小数字从个位开始编号')
      const selected = pick(
        host,
        options.map((unit) => '6个' + unit),
      )
      const read = numberField(host, '6 表示的数值')
      return () => {
        if (options[selected()] !== digit) return '从右边的个位开始数，数到第几格才遇到 6？'
        if (read() !== value) return '在 6 的右边补 0。右边原来有几个数位，就要补几个 0。'
        return true
      }
    },
  }
}

// The shifted row has a blank ones column, just as in the paper's vertical notation.
function herbDrawing(width: number, top: number, bottom: number, target: number) {
  const full = top + bottom
  const line = 66 + (150 * top) / width,
    end = 66 + (150 * full) / width
  const digits = (n: number, y: number, shift = 0) =>
    String(n)
      .split('')
      .reverse()
      .map((d, i) => '<text x="' + (323 - (i + shift) * 21) + '" y="' + y + '">' + d + '</text>')
      .join('')
  const topWin = target === 0,
    totalWin = target === 2
  const highlight = [width * top, (width * bottom) / 10, width * full][target]
  const right = target === 1 ? 302 : 323
  const first = right - (String(highlight).length - 1) * 21
  const y = topWin ? 75 : totalWin ? 137 : 102
  return `<svg viewBox="0 0 344 202" role="img" aria-label="左图宽 ${width} 米，上方白芍高 ${top} 米、下方黄连高 ${bottom} 米。右图竖式框住${topWin ? '第一个部分积' : totalWin ? '最后的积' : '第二个部分积'}。">
  <g font-size="15" fill="#1a5265" text-anchor="middle" font-weight="700">
    <text x="123" y="25">${width} 米</text>
    <path d="M48 26V34 M198 26V34 M48 31H198" stroke="#397383" stroke-width="1.5" fill="none"/>
    <rect x="48" y="66" width="150" height="${line - 66}" fill="#fae0d2"/>
    <rect x="48" y="${line}" width="150" height="${end - line}" fill="#a6e2bf"/>
    <path d="M48 66H198V${end}H48Z M48 ${line}H198" stroke="#27665e" stroke-width="2" fill="none"/>
    <text x="135" y="55" font-size="14" fill="#884216">白芍</text>
    <path d="M104 ${(66 + line) / 2}V50H115" stroke="#934820" fill="none" stroke-width="1.6"/>
    <text x="123" y="${(end + line) / 2 + 6}" fill="#205247">黄连</text>
    <text x="21" y="65">${top}米</text>
    <text x="21" y="${(end + line) / 2 + 6}">${bottom}米</text>
    <path d="M39 66H46M39 ${line}H46M39 ${end}H46M42 66V${end}" stroke="#397383" stroke-width="1.3"/>
    <text x="107" y="192">① 种植基地</text>
    <text x="271" y="192">② 竖式</text>
  </g>
  <g fill="#19485f" font-size="19" font-family="monospace" text-anchor="middle">
    <rect x="${first - 13}" y="${y}" width="${right - first + 26}" height="24" rx="4" fill="#ffe8a6" stroke="#c57313" stroke-width="2" stroke-dasharray="4 2"/>
    <path d="M203 ${y + 12}h${first - 222}l-6 -5m6 5l-6 5" stroke="#af5602" fill="none" stroke-width="2.5"/>
    ${digits(width, 30)}${digits(full, 57)}<text x="250" y="57">×</text>
    <path d="M225 67H335 M225 132H335" stroke="#264d5e" stroke-width="2"/>
    ${digits(width * top, 94)}${digits((width * bottom) / 10, 121, 1)}${digits(width * full, 156)}
  </g></svg>`
}

const herbs: Maker = (v) => {
  const [w, t, b, target] = [
    [108, 8, 60, 1],
    [117, 5, 40, 0],
    [208, 6, 70, 2],
  ][v]
  const height = t + b
  const names = ['种植白芍的面积', '种植基地的周长', '种植黄连的面积', '种植基地的面积']
  const result = [w * t, w * b, w * height][target]
  const choice = [0, 2, 3][target]
  return {
    title: '药田里藏着的竖式',
    prompt:
      '这块长方形药田宽 ' + w + ' 米，白芍、黄连各占一条。图②箭头指向的那一行在图①里表示什么？它实际有多少平方米？',
    strategy: '把每行部分积还原成一块地',
    hints: [
      '想一想 ' + height + ' 是哪两个数相加。长方形面积要用长乘宽。',
      '第一个部分积从个位写起。第二行最右边的数字在十位上，末尾还有一个没写的 0。',
    ],
    steps: [
      '两块地一样宽，另一条边长 ' + t + '＋' + b + '＝' + height + '（米）。',
      '上边白芍是 ' + w + '×' + t + '＝' + w * t + '（平方米）。',
      '下边黄连是 ' + w + '×' + b + '＝' + w * b + '（平方米）。竖式里的 ' + (w * b) / 10 + ' 是这么多个十。',
      '合起来有 ' + w * height + ' 平方米。箭头指的是' + names[choice] + '，选 ' + letters[choice] + '。',
    ],
    why: '把长方形按两种作物拆开，正好对应竖式的两行部分积。相加得到整块地的面积。',
    alternate:
      target === 2
        ? '把宽拆开再算。' + w + '×' + height + '＝' + (w - 8) + '×' + height + '＋8×' + height + '＝' + result + '。'
        : '也可以用总面积减另一块的面积。' +
          w * height +
          '－' +
          (w * height - result) +
          '＝' +
          result +
          '（平方米）。',
    mount(host) {
      box(host, 'herb', herbDrawing(w, t, b, target))
      const selected = pick(host, names)
      const area = numberField(host, '箭头所指', '平方米')
      return () => {
        if (selected() === 1) return '两段长度相乘得到的是面积。周长要沿四条边走一圈。'
        if (selected() !== choice)
          return '请再看方框在哪一行。第一行部分积乘的是个位，第二行乘的是整十，最后才把两块合起来。'
        if (area() !== result)
          return target === 1
            ? '看清最右边的数字对着十位还是个位。把没写的 0 补出来。'
            : '选对了地块。再按这块地的两条边长算一次面积。'
        return true
      }
    },
  }
}

const plastic: Maker = (v) => {
  const count = [100000000, 80000000, 120000000][v]
  const tag = ['1亿', '8000万', '1亿2000万'][v]
  const pack = [100, 100, 200][v]
  const grams = count / pack,
    kg = grams / 1000
  const answers = [
    [10, 100, 1000, 10000],
    [80, 800, 8000, 80000],
    [6, 60, 6000, 600],
  ][v]
  return {
    title: '塑料袋减量站',
    prompt:
      '每少生产 ' + pack + ' 个塑料袋，约少排放 1 克二氧化碳。如果减少生产 ' + tag + ' 个，约能少排放多少千克？',
    strategy: '先按袋分组，再把克换成千克',
    hints: [
      '把 ' + pack + ' 个袋子看成一组。能分几组，就减少几克。',
      '要把克换成千克，每 1000 克打成一包。看看一共够几包？',
    ],
    steps: [
      '把 ' + tag + ' 写成 ' + bands(count) + '。',
      count + '÷' + pack + '＝' + grams + '（组），每组 1 克，约少排放 ' + grams + ' 克。',
      grams + '÷1000＝' + kg + '（千克）。选 ' + letters[answers.indexOf(kg)] + '。',
    ],
    why: '先按个数分组，求出减少了几克。再按每 1000 克一份，算出有几千克。',
    alternate:
      '先凑出 1 千克。少生产 ' +
      pack +
      '×1000＝' +
      pack * 1000 +
      ' 个袋子就能减排约 1 千克。' +
      count +
      '÷' +
      pack * 1000 +
      '＝' +
      kg +
      '（千克）。',
    mount(host) {
      const board = box(host, 'eco', '<b>' + tag + ' 个</b><i>每 ' + pack + ' 个减排约 1 克</i>')
      const g = numberField(board, '约减排', '克')
      box(board, 'caption', '再换成千克，选出正确的数')
      const read = pick(host, answers.map(String))
      return () => {
        if (g() !== grams) return '先别急着换单位。总个数除以每组的个数，分出了几组？'
        if (answers[read()] !== kg) return '你已经算出了克数。1 千克有 1000 克，换成千克后数字会变小。'
        return true
      }
    },
  }
}

const mentalSets = [
  [
    [
      [15, 6],
      [140, 7],
      [32, 30],
      [190, 20],
    ],
    [
      [25, 8],
      [160, 6],
      [43, 20],
      [170, 40],
    ],
    [
      [35, 4],
      [130, 9],
      [24, 50],
      [230, 30],
    ],
  ],
  [
    [
      [60, 70],
      [403, 30],
      [507, 40],
      [260, 60],
    ],
    [
      [80, 30],
      [205, 60],
      [609, 20],
      [350, 40],
    ],
    [
      [90, 50],
      [704, 40],
      [302, 80],
      [170, 80],
    ],
  ],
]

const split = (a: number, b: number) => {
  const x = a > 100 ? 100 : 10
  const big = Math.floor(a / x) * x
  return big + '×' + b + '＋' + (a - big) + '×' + b + '＝' + big * b + '＋' + (a - big) * b
}

function mental(v: number, second: boolean): Puzzle {
  const rows = mentalSets[Number(second)][v]
  const stripped = (x: number) => (x % 10 === 0 ? x / 10 : x)
  return {
    title: second ? '口算快船 · 零的座位' : '口算快船 · 四张船票',
    prompt: second
      ? '四张船票的编码都含有 0。直接写出积，留意夹在中间的 0 和末尾的 0。'
      : '每张船票都少了一个积。先在心里算，写完四张再检票。',
    strategy: second ? '只把末尾的 0 暂时移开' : '先算几个十，再换成几个一',
    hints: [
      '整十数表示几个十。两个整十数相乘，算到的是几个百。',
      second
        ? '中间的 0 不能直接去掉。把三位数拆成整百和个位，分别乘，再合起来。'
        : '先把末尾的 0 圈起来，乘完后记得补回。算出来的积自己带的 0 也要留着。',
    ],
    steps: rows.map(([a, b]) => {
      const small = stripped(a) * stripped(b)
      const unit = (a * b) / small === 100 ? '百' : '十'
      const work =
        a * b === small
          ? split(a, b)
          : a > 100 && a % 10
            ? split(a, b)
            : stripped(a) + '×' + stripped(b) + '＝' + small + '，得到 ' + small + ' 个' + unit
      return a + '×' + b + '。' + work + '，所以是 ' + a * b + '。'
    }),
    why: '末尾的 0 表示乘了几个 10。中间的 0 占着数位，不能随便拿走。',
    alternate: second
      ? '换一种拆法看第二张。' +
        rows[1][0] +
        '×' +
        rows[1][1] +
        '＝' +
        rows[1][0] +
        '×' +
        rows[1][1] / 10 +
        '×10＝' +
        (rows[1][0] * rows[1][1]) / 10 +
        '×10＝' +
        rows[1][0] * rows[1][1] +
        '。'
      : '最后一张也可以拆开。' +
        rows[3][0] +
        '×' +
        rows[3][1] +
        '＝' +
        split(rows[3][0], rows[3][1]) +
        '＝' +
        rows[3][0] * rows[3][1] +
        '。',
    mount(host) {
      const tray = box(host, 'tickets')
      const values = rows.map(([a, b], i) => {
        const ticket = box(tray, 'ticket', '<i>0' + (i + 1) + '</i>')
        const get = numberField(ticket, a + ' × ' + b + ' ＝')
        ticket.addEventListener('input', () => ticket.classList.toggle('dn-filled', Number.isFinite(get())))
        return get
      })
      return () => {
        for (let i = 0; i < rows.length; i++) {
          const [a, b] = rows[i],
            n = values[i](),
            target = a * b
          const msg = '第 ' + (i + 1) + ' 张船票'
          if (!Number.isFinite(n)) return msg + '还缺一个整数。'
          if (n === target) continue
          if (n * 10 === target || n * 100 === target || n === target * 10)
            return msg + '的 0 好像坐错了位置。先算不带末尾 0 的乘法，再补回每个因数末尾的 0。'
          if (a > 100 && a % 10 !== 0)
            return msg + '要留意中间的 0。先算 ' + (a - (a % 100)) + '×' + b + '，再加 ' + (a % 100) + '×' + b + '。'
          return msg + '再试一次。把第一个数拆成两部分，分别乘 ' + b + '，再相加。'
        }
        return true
      }
    },
  }
}

const longSets = [
  [
    [38, 14],
    [46, 23],
    [57, 32],
  ],
  [
    [106, 33],
    [204, 42],
    [305, 26],
  ],
  [
    [245, 30],
    [326, 40],
    [187, 50],
  ],
  [
    [168, 15],
    [218, 25],
    [136, 14],
  ],
]

function factors(a: number, b: number) {
  return [...String(b)]
    .reverse()
    .map((digit, shift) => ({
      digit: Number(digit),
      shift,
      raw: a * Number(digit),
      part: a * Number(digit) * 10 ** shift,
    }))
    .filter((item) => item.digit !== 0)
}

function mill(host: HTMLElement, a: number, b: number, verify = false): () => true | string {
  const board = box(host, 'paper')
  const heading = verify ? '交换验算' : '列竖式'
  const units = ['个', '十', '百']
  const cols = ['万', '千', '百', '十', '个']
  const stamp = (row: HTMLElement, val: string, offset: number) => {
    const digits = val.padStart(5 - offset, ' ') + ' '.repeat(offset)
    row.innerHTML =
      digits.length > 5
        ? '<i>向左移太远啦</i>'
        : [...digits]
            .map((d, j) => '<span class="' + (j >= 5 - offset ? 'dn-gap' : '') + '">' + d + '</span>')
            .join('')
  }
  const head = box(board, 'print', '<b>' + heading + '</b>')
  box(head, 'digits', cols.map((t) => '<span>' + t + '</span>').join(''))
  const lineA = box(board, 'print', '<b>' + a + ' × ' + b + '</b>')
  stamp(box(lineA, 'digits'), String(a), 0)
  const lineB = box(board, 'print', '<b>×</b>')
  stamp(box(lineB, 'digits'), String(b), 0)
  const parts = factors(a, b)
  const rows = [...parts, { digit: 0, shift: 0, raw: a * b, part: a * b }].map(({ digit, shift, raw }, i) => {
    const total = i === parts.length
    const row = box(board, 'write')
    if (total) row.classList.add('dn-sum')
    const label = total ? (verify ? '验算得数' : '最后的积') : a + '×' + digit
    const read = numberField(row, label)
    const input = row.querySelector('input')!
    input.setAttribute('aria-label', heading + '第' + (i + 1) + '行 ' + label)
    input.maxLength = total ? 5 : 4
    const columns = box(row, 'digits')
    let offset = shift ? -1 : 0
    const render = () => {
      const val = read()
      stamp(columns, Number.isFinite(val) ? String(val) : '?', Math.max(0, offset))
    }
    input.addEventListener('input', render)
    if (shift) {
      const control = box(row, 'shift', '<span>末位对准</span>')
      const keys = units.map((u, j) => {
        const el = button(control, u + '位', () => {
          offset = j
          keys.forEach((key, k) => key.setAttribute('aria-pressed', String(j === k)))
          render()
        })
        el.setAttribute('aria-pressed', 'false')
        el.setAttribute('aria-label', heading + '第' + (i + 1) + '行末位对准' + u + '位')
        return el
      })
    }
    render()
    return () => {
      const lead = heading + ' · ' + label
      if (!Number.isFinite(read())) return lead + ' 还缺一个数。'
      if (total) return read() === raw || lead + ' 要把右边对好位的各行相加。空出来的末位相当于 0，别漏了进位。'
      if (read() !== raw) {
        if (shift && read() === raw * 10 ** shift)
          return lead + ' 先只算这个数字乘出的积，后面的 0 交给“末位对准”来表示。'
        return lead + ' 再算一次。从个位算起，满十向前一位进一。'
      }
      if (offset < 0) return lead + ' 已经算完。再点一下“末位对准”，给这一行找好位置。'
      if (offset !== shift)
        return lead + ' 这一行用的是第二个因数从右数第 ' + (shift + 1) + ' 个数字，末位应该写在它正下方。'
      return true
    }
  })
  return () => {
    for (const check of rows) {
      const result = check()
      if (result !== true) return result
    }
    return true
  }
}

function column(v: number, group: number): Puzzle {
  const [a, b] = longSets[group][v]
  const ones = b % 10,
    tens = Math.floor(b / 10)
  const verify = group === 3,
    round = group === 2
  const whole = a * b,
    partial = a * tens
  const parts = factors(b, a)
  const invert = '把两个因数交换，' + b + '×' + a + '＝' + parts.map((p) => p.part).join('＋') + '＝' + whole + '。'
  const base = Math.ceil(a / 100) * 100
  return {
    title: ['竖式机 · 第一次移位', '竖式机 · 中间的零', '竖式机 · 整十乘数', '双保险 · 交换验算'][group],
    prompt:
      '列竖式计算 ' +
      a +
      '×' +
      b +
      '。先填每行小乘法的积，再点选这一行的末位要对准哪一位。' +
      (verify ? '带 ※ 的任务还要交换两个因数，再算一遍验算。' : ''),
    strategy: round ? '先乘一位数，再对准十位' : verify ? '分位相乘，再交换验算' : '从个位算起，每行认准数位',
    hints: [
      round
        ? '乘数末尾是 0，个位乘出的积也是 0。只写十位乘出的这一行。'
        : '把 ' + b + ' 拆成 ' + ones + ' 和 ' + tens * 10 + '。从右向左，先算个位上的数乘出的积。',
      '第二个因数的哪一位在乘，就把这一行的最后一个数字对准哪一位。' +
        (verify ? '交换后有三行部分积，最后一行要看百位。' : ''),
    ],
    steps: round
      ? [
          b + ' 是 ' + tens + ' 个十，先算 ' + a + '×' + tens + '＝' + partial + '。',
          '把 ' + partial + ' 的末位写在十位，表示 ' + partial + ' 个十，也就是 ' + whole + '。',
        ]
      : [
          '个位上的 ' + ones + ' 表示 ' + ones + ' 个一。' + a + '×' + ones + '＝' + a * ones + '，末位与个位对齐。',
          '十位上的 ' +
            tens +
            ' 表示 ' +
            tens +
            ' 个十。' +
            a +
            '×' +
            tens +
            '＝' +
            partial +
            '，这一行末位对准十位，实际是 ' +
            partial * 10 +
            '。',
          '把两行按位相加。' + a * ones + '＋' + partial * 10 + '＝' + whole + '。',
          ...(verify ? [invert] : []),
        ],
    why:
      a +
      '×' +
      b +
      '＝' +
      whole +
      '。' +
      (verify ? '调换因数，算到的积相同，验算通过。' : '部分积左移一位，相当于乘了 10。'),
    alternate: round
      ? '把第一个因数拆成整百和剩余两部分。' + split(a, b) + '＝' + whole + '。'
      : verify
        ? '再换一种方法。把 ' +
          a +
          ' 看成 ' +
          base +
          ' 减 ' +
          (base - a) +
          '，所以 ' +
          base +
          '×' +
          b +
          '－' +
          (base - a) +
          '×' +
          b +
          '＝' +
          base * b +
          '－' +
          (base - a) * b +
          '＝' +
          whole +
          '。'
        : '横着拆开也能算。' + split(a, b) + '＝' + whole + '。两种写法算出相同的积，就更有把握了。',
    mount(host) {
      const area = box(host, 'mills')
      const first = mill(area, a, b)
      const second = verify ? mill(area, b, a, true) : null
      return () => {
        const answer = first()
        if (answer !== true) return answer
        return second ? second() : true
      }
    },
  }
}

export const numbers: Record<string, Maker> = {
  f1a: mars,
  f1b: order,
  f3a: (v) => compare(v, false),
  f3b: (v) => compare(v, true),
  f8: pattern,
  c1: places,
  c2: herbs,
  c5: plastic,
  k1a: (v) => mental(v, false),
  k1b: (v) => mental(v, true),
  k2a: (v) => column(v, 0),
  k2b: (v) => column(v, 1),
  k2c: (v) => column(v, 2),
  k2d: (v) => column(v, 3),
}
