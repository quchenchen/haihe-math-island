import { numberField, choices, rng, type Maker, type Job } from '../jobs/types.ts'
import { readAmount } from '../jobs/bank.ts'
import { splitProduct } from '../jobs/cargo.ts'

type Check = () => true | string
const positions = ['千万', '百万', '十万', '万', '千', '百', '十', '个']
const digits = [...'0123456789'].map(Number)
function panel(host: HTMLElement, cls: string, html = '') {
  const el = document.createElement('div')
  el.className = 'hn-' + cls
  el.innerHTML = html
  host.append(el)
  return el
}
function key(host: HTMLElement, label: string, run: () => void) {
  const el = document.createElement('button')
  el.type = 'button'
  el.textContent = label
  el.onclick = run
  host.append(el)
  return el
}
function all(...checks: Check[]): Check {
  return () => {
    for (const check of checks) {
      const result = check()
      if (result !== true) return result
    }
    return true
  }
}
function field(host: HTMLElement, title: string, unit: string, expected: number, error: string): Check {
  const read = numberField(host, title, unit)
  return () => (!Number.isFinite(read()) ? '请把“' + title + '”填成整数。' : read() === expected || error)
}
function pick(host: HTMLElement, options: string[], answer: number, hint: string): Check {
  const read = choices(host, options)
  return () => (read() < 0 ? '请先选一个方案。' : read() === answer || hint)
}
function strip(host: HTMLElement, labels: string[], onPick: (i: number) => void, cls = 'strip') {
  const row = panel(host, cls)
  const buttons = labels.map((name, i) => {
    const b = key(row, name, () => onPick(i))
    if (cls === 'strip') b.setAttribute('aria-label', '从左数第 ' + (i + 1) + ' 位，数字 ' + name)
    return b
  })
  return (active: number[]) => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(active.includes(i))))
}
function receipt(host: HTMLElement, title: string, ...lines: string[]) {
  return panel(host, 'receipt', '<b>' + title + '</b>' + lines.map((line) => '<span>' + line + '</span>').join(''))
}
function rotate<T>(list: T[], amount: number) {
  const n = amount % list.length
  return list.slice(n).concat(list.slice(0, n))
}
function job(title: string, prompt: string, hints: Job['hints'], why: string, mount: Job['mount']): Job {
  return { title, prompt, hints, why, mount }
}

// The upper bead is worth five. Only beads touching the beam (or stacked against it) count.
export function abacusDigits(seed: number, stage: number) {
  const rand = rng(seed * 54321 + stage * 9753)
  const hi = 5 + ((seed + stage) % 5),
    mid = rand(1, 4),
    lo = rand(5, 9)
  return stage ? [hi, mid, 0, 0, 0, lo, 0, mid] : [hi, 0, 0, mid, 0, 0, lo, 0]
}
function abacus(stage: number, seed: number): Job {
  const wanted = abacusDigits(seed, stage),
    total = Number(wanted.join(''))
  const words = readAmount(total)
  return job(
    stage ? '修复拨错的账本' : '算盘上的砖厂订单',
    stage
      ? '电报写着“' + words + '”。选中一档，点上珠或设置下珠颗数，修好拨错的账。'
      : '砖厂收到一张算盘订单。写下砖的块数，再选出广播员应该念的那一句。',
    [
      '只数靠梁的珠子。一颗上珠算 5，一颗下珠算 1。',
      '从右数四档是个级，往左四档是万级。空档用 0 占位，读数时中间连续的零只读一个。',
    ],
    wanted.slice(0, 4).join('') +
      ' 万和 ' +
      Number(wanted.slice(4).join('')) +
      ' 合起来是 ' +
      total +
      '，读作' +
      words +
      '。',
    (host) => {
      const state = wanted.slice()
      if (stage) {
        state[seed % 2] = 0
        state[5] -= 5
        state[6] = 1 + (seed % 4)
      }
      const box = panel(host, 'abacus')
      panel(box, 'groups', '<span>万级</span><span>个级</span>')
      const rails = panel(box, 'rails')
      let active = 0
      const buttons = state.map((_, i) => {
        if (stage)
          return key(rails, '', () => {
            active = i
            paint()
          })
        return panel(rails, 'static')
      })
      const controls = stage ? panel(box, 'controls') : null
      const upper =
        controls &&
        key(controls, '', () => {
          state[active] += state[active] < 5 ? 5 : -5
          paint()
        })
      const count =
        controls &&
        strip(
          controls,
          ['0', '1', '2', '3', '4'],
          (i) => {
            state[active] = (state[active] >= 5 ? 5 : 0) + i
            paint()
          },
          'lower',
        )
      function paint() {
        buttons.forEach((button, i) => {
          const n = state[i],
            up = n >= 5,
            down = n % 5
          button.innerHTML =
            '<small>' +
            positions[i] +
            '</small><span class="hn-rod"><i class="' +
            (up ? 'lit' : '') +
            '" style="top:' +
            (up ? 22 : 2) +
            'px"></i><b></b>' +
            [0, 1, 2, 3]
              .map(
                (j) =>
                  '<i class="' +
                  (j < down ? 'lit' : '') +
                  '" style="top:' +
                  (39 + j * 13 + (j < down ? 0 : 22)) +
                  'px"></i>',
              )
              .join('') +
            '</span>'
          button.setAttribute('aria-label', positions[i] + '位，上珠' + Number(up) + '颗，下珠' + down + '颗靠梁')
          if (stage) button.setAttribute('aria-pressed', String(active === i))
        })
        if (upper && count) {
          upper.textContent = positions[active] + '位 · ' + (state[active] >= 5 ? '拨开上珠 −5' : '拨上珠 ＋5')
          count([state[active] % 5])
        }
      }
      paint()
      panel(box, 'caption', stage ? '按 0～4 设置靠梁的下珠颗数。' : '看中间的横梁。亮色珠子靠梁才算数。')
      if (stage)
        return () => {
          const wrong = state.findIndex((n, i) => n !== wanted[i])
          return wrong < 0 || '核对' + positions[wrong] + '位。这一档目前是 ' + state[wrong] + '，和电报里的一样吗？'
        }
      const readings = rotate(
        [words, readAmount(total + wanted[3] * 90000), readAmount(total + wanted[6] * 90)],
        seed,
      )
      return all(
        field(host, '订砖', '块', total, '从高位往低位读，每档写一位，空档别漏掉。'),
        pick(host, readings, readings.indexOf(words), '核对每一级中“万”和“十”的位置，连续几个零只读一次。'),
      )
    },
  )
}

function places(stage: number, seed: number): Job {
  const a = 2 + ((seed + stage) % 7),
    unit = (stage ? 4 : 0) + ((seed * 3 + 3) % 4),
    other = (stage ? 0 : 4) + ((seed + 1) % 4)
  const row = [9, 0, 0, 1, 0, 0, 0, 1]
  row[unit] = row[other] = a
  const n = Number(row.join('')),
    value = a * 10 ** (7 - unit),
    group = stage ? n % 10000 : Math.floor(n / 10000)
  const label = stage ? '个' : '万'
  return job(
    stage ? '修复个级计数灯' : '点亮万级计数灯',
    '港口客流牌上有两个 ' + a + '。点亮' + label + '级里的 ' + a + '，再核对它代表的人数和这一级的数。',
    [
      '从右起每四位分成一级。一个数字在不同位置，代表的量也不同。',
      '找出这一位的计数单位。拿这个数字乘计数单位，再单独读出这四位。',
    ],
    n + ' 的' + label + '级是 ' + group + '，' + positions[unit] + '位的 ' + a + ' 代表 ' + value + ' 人。',
    (host) => {
      let active = -1
      const select = strip(host, row.map(String), (i) => {
        active = i
        select([i])
      })
      return all(
        () => active === unit || '从右向左四位一组，找' + label + '级里的 ' + a + '。',
        field(host, '这个 ' + a + ' 代表', '人', value, '每向左移动一位，所代表的数就乘 10。'),
        field(host, label + '级有', stage ? '个一' : '个万', group, '只取这一组的四位数字，别把两级合起来。'),
      )
    },
  )
}
function compare(stage: number, seed: number): Job {
  const base = (3200 + ((seed * 17) % 6300)) * 10000
  const lots = [base - 1, base + 86, base + 608, base + 860]
  const order = stage ? lots.slice().reverse() : lots
  const chips = rotate([lots[2], lots[0], lots[3], lots[1]], seed)
  const dir = stage ? '从多到少' : '从少到多'
  return job(
    stage ? '大船优先进港' : '轻船先过闸',
    '四艘船各载一批螺丝。按数量' + dir + '点船排队，再点已选的船可退队。',
    ['先比位数。位数一样，从最高位开始逐位看。', '前面的数字相同就接着看。遇到第一处不同，就可以判断大小。'],
    dir + '依次是 ' + order.join(stage ? ' ＞ ' : ' ＜ ') + '。从高位看，先出现差别的那一位决定顺序。',
    (host) => {
      const board = panel(host, 'lots'),
        queue: number[] = []
      const buttons = chips.map((n) =>
        key(board, '', () => {
          const i = queue.indexOf(n)
          if (i < 0) queue.push(n)
          else queue.splice(i, 1)
          paint()
        }),
      )
      function paint() {
        buttons.forEach((b, j) => {
          const index = queue.indexOf(chips[j])
          b.innerHTML = '<span>' + (index < 0 ? '＋' : index + 1) + '</span>' + chips[j]
          b.setAttribute('aria-pressed', String(index >= 0))
        })
      }
      paint()
      return () => {
        if (queue.length !== 4) return '还有船没排好队。'
        const i = queue.findIndex((n, j) => j > 0 && (stage ? n > queue[j - 1] : n < queue[j - 1]))
        return i < 0 || '第 ' + i + ' 艘和第 ' + (i + 1) + ' 艘顺序反了，找找从左数第几位开始不同。'
      }
    },
  )
}
function rewrite(stage: number, seed: number): Job {
  const a = 2 + ((seed * 3) % 17),
    b = 100 + ((seed * 137) % 9700),
    t = a * 10000 + b
  return job(
    stage ? '合并两仓的存货' : '给仓单换单位',
    stage
      ? '北仓 ' + a + ' 亿粒种子，南仓 ' + b + ' 万粒。合并后先按万粒登记，再写出完整粒数。'
      : '给两张库存单换上较大的计数单位，种子一粒也不能少。',
    [
      '从个位起，每四位分一级。1 亿是 10000 万。',
      '改写成以万为单位的数，去掉整万数末尾四个 0。反过来写回原数，要补齐四位。',
    ],
    stage
      ? a + ' 亿 = ' + a * 10000 + ' 万，两仓共有 ' + t + ' 万粒，即 ' + t * 10000 + ' 粒。'
      : b * 10000 + ' 粒 = ' + b + ' 万粒，' + a * 100000000 + ' 粒 = ' + a + ' 亿粒。改写前后数量相等。',
    (host) => {
      receipt(
        host,
        '种子仓 · 出入库单',
        stage ? '北仓 ' + a + ' 亿粒' : '南仓 ' + b * 10000 + ' 粒',
        stage ? '南仓 ' + b + ' 万粒' : '北仓 ' + a * 100000000 + ' 粒',
      )
      return stage
        ? all(
            field(host, '两仓共有', '万粒', t, '先把北仓的亿换成万，再加南仓的数量。'),
            field(host, '完整粒数', '粒', t * 10000, '换回粒时，每一万都代表 10000 粒。'),
          )
        : all(
            field(host, '南仓', '万粒', b, '万位右边有四个数位。'),
            field(host, '北仓', '亿粒', a, '亿位右边有八个数位。'),
          )
    },
  )
}
function round(stage: number, seed: number): Job {
  const unit = stage ? '亿' : '万',
    scale = stage ? 1e8 : 1e4
  const base = stage ? 19 + 10 * (seed % 6) : 62 + (seed % 35)
  const next = stage ? 5 + (seed % 5) : (seed * 7) % 10
  const n = base * scale + next * (scale / 10) + 617
  const result = Math.round(n / scale)
  return job(
    stage ? '亿级大屏进位' : '给客流报数',
    '大屏只能显示到' + unit + '位。点出决定是否进位的数字，再填入四舍五入后的结果。',
    [
      '保留到哪一位，就看它右边紧挨的一位。',
      '决定进位的数是 0 到 4 就舍去，是 5 到 9 就向左进一，遇到 9 继续向左进位。',
    ],
    n +
      ' 的' +
      (stage ? '千万' : '千') +
      '位是 ' +
      next +
      '，' +
      (next >= 5 ? '进一' : '舍去') +
      '后约为 ' +
      result +
      ' ' +
      unit +
      '。',
    (host) => {
      let chosen = -1
      const mark = strip(host, [...String(n)], (i) => {
        chosen = i
        mark([i])
      })
      return all(
        () => chosen === String(base).length || '点保留数位右边紧挨的那一位。',
        field(host, '约有', unit + '人次', result, '注意要不要进一，保留部分末尾的 9 进一会变成 0。'),
      )
    },
  )
}
function compose(stage: number, seed: number): Job {
  const wanted = [2 + ((seed + stage) % 7), 0, 0, 0, 0, 0, 0, 0]
  wanted[stage ? 1 : 3] = 4 + (seed % 6)
  wanted[stage ? 4 : 5] = 2 + (seed % 8)
  wanted[stage ? 7 : 6] = 3 + (seed % 7)
  const parts = wanted.flatMap((d, i) => (d ? [d + ' 个' + (i === 7 ? '一' : positions[i])] : []))
  const n = Number(wanted.join(''))
  return job(
    stage ? '重组乱序编号' : '拼装库房编号',
    rotate(parts, stage ? 3 : 1).join('、') + '。点选数位后按下数字，拼出仓库编号，空位留 0。',
    [
      '先找最高的计数单位。千万位到个位一共八格。',
      '从右往左依次是个、十、百、千、万、十万、百万、千万。不要按收到的顺序直接拼接。',
    ],
    parts.join('、') + ' 组成 ' + n + '，读作' + readAmount(n) + '。',
    (host) => {
      const board = panel(host, 'register'),
        row = panel(board, 'strip'),
        state = Array<number>(8).fill(0)
      let cursor = 0
      const buttons = positions.map((label, i) =>
        key(row, '', () => {
          cursor = i
          paint()
        }),
      )
      function paint() {
        buttons.forEach((b, i) => {
          b.innerHTML = '<small>' + positions[i] + '</small>' + state[i]
          b.setAttribute('aria-pressed', String(cursor === i))
        })
      }
      const pad = panel(board, 'pad')
      digits.forEach((n) =>
        key(pad, String(n), () => {
          state[cursor] = n
          cursor = (cursor + 1) % 8
          paint()
        }),
      )
      paint()
      return () => {
        const i = state.findIndex((x, i) => x !== wanted[i])
        return i === -1 || '再看' + positions[i] + '位，材料单里有几个' + (i === 7 ? '一' : positions[i]) + '？'
      }
    },
  )
}
export function gateDigits(stage: number, seed: number) {
  const base = 22 + ((seed * 13) % 68),
    end = (seed * 293) % 1000
  const pivot = stage ? 7 + (seed % 3) : seed % 3
  const limit = base * 10000 + pivot * 1000 + end
  const want = base + stage
  const allowed = digits.filter((d) => {
    const n = base * 10000 + d * 1000 + end
    return (stage ? n < limit : n > limit) && Math.round(n / 10000) === want
  })
  return { base, end, limit, want, allowed }
}
function digitGate(stage: number, seed: number): Job {
  const { base, end, limit, want, allowed } = gateDigits(stage, seed)
  const sample = base + '□' + String(end).padStart(3, '0')
  const op = stage ? '小于' : '大于'
  return job(
    stage ? '锁定货量上限' : '守住发货底线',
    sample + ' ' + op + ' ' + limit + '，四舍五入到万位约为 ' + want + ' 万。点亮 □ 里所有能填的数字。',
    [
      '先看方框在什么数位。找出让约数正确的那一半数字。',
      '把这些数字填回去和货量限制比较。相等不符合严格的大于或小于。',
    ],
    '先按千位筛出 ' +
      (stage ? '5 到 9' : '0 到 4') +
      '，再保留' +
      op +
      ' ' +
      limit +
      ' 的数。方框可填 ' +
      allowed.join('、') +
      '。',
    (host) => {
      receipt(host, '双重闸门', sample + ' ' + (stage ? '＜' : '＞') + ' ' + limit, sample + ' ≈ ' + want + ' 万')
      const active = new Set<number>()
      const toggle = strip(
        host,
        digits.map(String),
        (i) => {
          if (active.has(i)) active.delete(i)
          else active.add(i)
          toggle([...active])
        },
        'pad',
      )
      toggle([])
      return () => {
        const wrong = [...active].find((v) => !allowed.includes(v))
        if (wrong !== undefined) return '试着把 ' + wrong + ' 填回去，大小和近似数都合适吗？'
        return active.size === allowed.length || '还有数字能同时通过两道闸门。'
      }
    },
  )
}

// A second stamp means the player could move between a base fact and a shipment.
function mental(stage: number, seed: number): Job {
  const a = stage ? 2 + (seed % 7) : 11 + (seed % 9),
    b = 3 + ((seed * 3) % 7)
  const rate = stage ? 100 : 10,
    x = a * rate,
    y = b * 10,
    n = x * y
  return job(
    stage ? '找回丢掉的箱数' : '快装木栈道',
    stage
      ? '石库收了 ' + n + ' 块地砖，每箱 ' + x + ' 块。先补出小算式，再反推出箱数。'
      : '每箱 ' + x + ' 块木板，有 ' + y + ' 箱。先口算去掉整十因数末尾的 0 后的小算式，再报出总块数。',
    [
      '先算去掉两个因数末尾所有 0 后的小算式，注意小算式的积本身也可能有 0。',
      stage
        ? '每箱数量缩小到原来的百分之一，箱数缩小到原来的十分之一，积就缩小到原来的千分之一。'
        : '每个因数都缩小到原来的十分之一，积就缩小到原来的百分之一。',
    ],
    a +
      ' × ' +
      b +
      ' = ' +
      a * b +
      '，把两个因数末尾共 ' +
      (stage ? 3 : 2) +
      ' 个 0 补回积后面，' +
      x +
      ' × ' +
      y +
      ' = ' +
      n +
      '。',
    (host) => {
      receipt(host, '整批装船', stage ? x + ' × □ = ' + n : x + ' × ' + y + ' = ？')
      return all(
        stage
          ? field(host, a + ' × □ = ' + a * b, '', b, '想想乘法口诀，或用积除以已知因数。')
          : field(host, a + ' × ' + b + ' =', '', a * b, '先把两位数拆成整十和个位，再分别乘。'),
        stage
          ? field(host, '一共', '箱', y, '小算式里补出的数字表示几个十，别忘了还原成整十箱。')
          : field(host, '合计', '块', n, '给小算式的积补足两个 0。积本身的 0 也要留下。'),
      )
    },
  )
}

export function shipment(zero: boolean, stage: number, seed: number) {
  const h = 1 + ((seed * 3 + stage) % 8),
    m = 2 + (seed % 7),
    l = 2 + ((seed * 2) % 7)
  const x = zero ? h * 100 + (stage ? m * 10 : l) : h * 100 + m * 10 + l
  const y = (2 + ((seed * 5) % 7)) * 10 + (zero && !stage ? 0 : 2 + ((seed * 3 + stage) % 7))
  return { x, y, ...splitProduct(x, y) }
}
// Keep full partial products right-aligned so a place lost to a zero stays visible.
function multiplication(zero: boolean, stage: number, seed: number): Job {
  const { x, y, ones, tens, product } = shipment(zero, stage, seed)
  const a = y % 10,
    b = y - a
  const title = zero ? (stage ? '接好尾数为零的灯串' : '给空位补零') : stage ? '追查漏装的整排' : '吊车分两趟'
  return job(
    title,
    '每箱 ' +
      x +
      ' 盏灯，共 ' +
      y +
      ' 箱。' +
      (zero
        ? '每排 10 箱，先搬散箱再搬整排。填好竖式，写完整的盏数，没有散箱就填 0。'
        : stage
          ? '每排 10 箱，第二趟吊完所有整排。仓管把第二趟登记成了 ' +
            tens / 10 +
            ' 盏。先选出这一趟的箱数，再修正竖式。'
          : '每排 10 箱。先选出第一趟散箱的箱数。第二趟吊完所有整排，填写两趟和总共的盏数。'),
    [
      '把箱数拆成几十箱和几箱。先算个位上的几箱，再算十位对应的整十箱。',
      '第二趟算的是 ' + x + ' 乘 ' + b + '。写完整盏数时，个位的 0 也要写出来，最后将两行相加。',
    ],
    '散箱 ' +
      x +
      ' × ' +
      a +
      ' = ' +
      ones +
      '，整排 ' +
      x +
      ' × ' +
      b +
      ' = ' +
      tens +
      '。合计 ' +
      (ones + tens) +
      ' 盏。' +
      (zero ? '即使某位乘积为零，也要保留这个数位。' : '十位上的 ' + b / 10 + ' 表示 ' + b + ' 箱。'),
    (host) => {
      const checks: Check[] = []
      if (!zero) {
        const labels = [a, b / 10, b, y].filter((v, i, arr) => arr.indexOf(v) === i)
        const options = rotate(labels, seed)
        checks.push(
          pick(
            host,
            options.map((n) => n + ' 箱'),
            options.indexOf(stage ? b : a),
            stage ? '第二趟运的是整排，每排十箱。' : '第一趟只运散箱，不到十箱。',
          ),
        )
      }
      const sheet = panel(
        host,
        'math',
        '<div><span>每箱</span><b>' + x + '</b></div><div><span>箱数</span><b>× ' + y + '</b></div>',
      )
      checks.push(
        field(sheet, '散箱', '', ones, a ? '先算乘数个位上的几箱。' : '没有散箱，这一趟有几盏灯？'),
        field(sheet, '整排', '', tens, '这行应该是整十箱的盏数，个位要对准上一行的个位。'),
        field(sheet, '合计', '', product, '把两个部分积按数位对齐相加，检查进位。'),
      )
      return all(...checks)
    },
  )
}
export function palletPlans(stage: number, seed: number) {
  const x = 106 + ((seed * 7) % 120),
    mult = [2, 3, 2][(seed + stage) % 3],
    divide = [2, 2, 3][(seed + stage) % 3]
  const y = 6 * (6 + ((seed + stage) % 9))
  const left = [x, y],
    right = [x * mult, y / divide]
  return { before: stage ? right : left, after: stage ? left : right, mult, divide }
}
function compareProduct(stage: number, seed: number): Job {
  const {
    before: [a, b],
    after: [c, d],
    mult,
    divide,
  } = palletPlans(stage, seed)
  const sign = Math.sign(a * b - c * d)
  return job(
    stage ? '拆大箱换小箱' : '合小箱换大箱',
    '把甲计划改成乙计划，每箱数量' +
      (stage ? '缩小到原来的几分之一' : '变为原来的几倍') +
      '？再给两笔总量连上比较符号。',
    [
      '总量是每箱盏数乘箱数。看两个因数各自怎样变化。',
      '一个因数扩大，另一个缩小。扩大和缩小的倍数相同，总量才相等。',
    ],
    '乙的每箱数量' +
      (stage ? '除以' : '乘') +
      mult +
      '，箱数' +
      (stage ? '乘' : '除以') +
      divide +
      '。核对总量，甲 ' +
      a * b +
      ' 盏，乙 ' +
      c * d +
      ' 盏。',
    (host) => {
      receipt(host, '灯笼仓 · 每箱盏数 × 箱数', '甲　' + a + ' × ' + b, '乙　' + c + ' × ' + d)
      const ratio = field(
        host,
        stage ? '每箱变为原来的 1 /' : '每箱变为原来的',
        stage ? '' : '倍',
        mult,
        '比较甲、乙每箱的盏数，先用大数除以小数。',
      )
      return all(
        ratio,
        pick(host, ['甲 ＜ 乙', '甲 ＝ 乙', '甲 ＞ 乙'], sign + 1, '再看箱数变化，别只看每箱有多少。'),
      )
    },
  )
}
function extension(stage: number, seed: number): Job {
  const a = 40 + (seed % 9),
    b = 6 + (seed % 4),
    factor = 2 + (seed % 3)
  const width = stage ? b * factor : b,
    area = a * width
  return job(
    stage ? '给苗圃改形不增地' : '扩建滨河苗圃',
    stage
      ? '原苗圃长 ' +
          a * factor +
          ' 米、宽 ' +
          b +
          ' 米。长改成 ' +
          a +
          ' 米，面积保持不变。点选新苗圃的宽度，再核对面积。'
      : '原苗圃面积 ' +
          area +
          ' 平方米，宽 ' +
          width +
          ' 米。长度不变，宽要变为原来的 ' +
          factor +
          ' 倍。点选新宽度，再报出新面积。',
    [
      '长方形的面积等于长乘宽。先看长变没变，再看宽。',
      stage
        ? '长缩小到原来的几分之一，宽就要扩大相同的倍数，面积才能不变。'
        : '长不变，宽变为原来的几倍，面积也变为原来的几倍。',
    ],
    stage
      ? '长除以 ' +
          factor +
          '，宽乘 ' +
          factor +
          '，新宽 ' +
          width +
          ' 米。' +
          a +
          ' × ' +
          width +
          ' = ' +
          area +
          ' 平方米。'
      : '新宽 ' +
          width +
          ' × ' +
          factor +
          ' = ' +
          width * factor +
          ' 米。面积也乘 ' +
          factor +
          '，变成 ' +
          area * factor +
          ' 平方米。',
    (host) => {
      const origW = stage ? b : width,
        target = origW * factor
      const options = rotate([origW, target, target + origW], seed)
      const board = panel(host, 'plots')
      const draw = (name: string, l: number) => {
        const box = panel(board, 'plot', '<small>' + name + '</small><div></div><b></b>')
        return (ww: number) => {
          const el = box.querySelector('div')!
          el.style.width = String((100 * l) / (stage ? a * factor : a)) + '%'
          el.style.height = String((76 * ww) / Math.max(...options)) + 'px'
          box.querySelector('b')!.textContent = ww ? '宽 ' + ww + ' 米' : '选宽度'
        }
      }
      draw('原地块', stage ? a * factor : a)(origW)
      const preview = draw('新地块', a)
      preview(0)
      let chosen = -1
      const sel = strip(
        host,
        options.map((v) => v + ' 米'),
        (i) => {
          chosen = options[i]
          sel([i])
          preview(chosen)
        },
        'width',
      )
      return all(
        () => chosen === target || '比较两块地的长与宽，调整新地块的宽度。',
        field(
          host,
          '新面积',
          '平方米',
          stage ? area : area * factor,
          stage ? '新旧苗圃占地一样大，算原来或现在的长乘宽都可以。' : '别把宽度的倍数直接加到面积上。',
        ),
      )
    },
  )
}
export function estimateOrder(stage: number, seed: number) {
  const qty = 12 + (seed % 15),
    floor = 10 * (11 + ((seed * 3) % 16)),
    price = floor + 1 + ((seed * 5) % 9)
  const rounded = stage ? floor : floor + 10,
    bound = rounded * qty,
    budget = bound + (stage ? -10 : 10)
  return { qty, floor, price, rounded, bound, budget }
}
function estimate(stage: number, seed: number): Job {
  const { qty, floor, price, bound, budget, rounded } = estimateOrder(stage, seed)
  const direction = stage ? '估小' : '估大'
  return job(
    stage ? '拦下超支的货单' : '批准够钱的订单',
    '采购 ' +
      qty +
      ' 把长椅，每把 ' +
      price +
      ' 元，预算 ' +
      budget +
      ' 元。只把单价估成相邻整十数，怎样才能证明钱一定' +
      (stage ? '不够' : '够') +
      '？',
    [
      '要证明钱够，试着多算一点。要证明不够，试着少算一点。',
      '长椅数量不变，用选好的整十单价乘数量。再看估出的总价和预算谁大。',
    ],
    '单价' +
      direction +
      '到 ' +
      rounded +
      ' 元，' +
      rounded +
      ' × ' +
      qty +
      ' = ' +
      bound +
      ' 元。连' +
      (stage ? '少算都超过预算，一定不够。' : '多算都在预算之内，一定够。'),
    (host) => {
      const board = receipt(host, '工地采购单', qty + ' 把 × ？ 元', '预算 ' + budget + ' 元')
      let chosen = -1
      const options = rotate([floor, floor + 10], seed)
      const select = strip(
        host,
        options.map((n) => (n === floor ? '估小到 ' : '估大到 ') + n),
        (i) => {
          chosen = options[i]
          select([i])
          board.querySelector('span')!.textContent = qty + ' 把 × ' + chosen + ' 元'
        },
        'width',
      )
      return all(
        () =>
          chosen === rounded ||
          (stage ? '多算后超支，实际可能够。试试反方向。' : '少算后没超支，实际可能不够。试试反方向。'),
        field(host, '估计总价', '元', bound, '按选中的整十单价算，数量保持不变。'),
      )
    },
  )
}

// Draw two concrete bars. Submitting a correct total alone cannot skip the representation.
function model(stage: number, seed: number): Job {
  const unit = 12 + ((seed * 7) % 24),
    copies = 2 + ((seed + stage) % 3),
    extra = 3 + (seed % 7)
  const total = unit * (copies + 1) + extra
  return job(
    stage ? '从两段总长倒推' : '画出两边的护栏',
    (stage ? '两岸护栏共 ' + total + ' 米。' : '北岸护栏长 ' + unit + ' 米。') +
      '南岸比北岸的 ' +
      copies +
      ' 倍多 ' +
      extra +
      ' 米。给南岸铺线段，再算' +
      (stage ? '北岸长多少米。' : '两岸一共多长。'),
    [
      '把北岸看成一份。铺出南岸对应的整份，再接上多出的那段。',
      stage ? '两岸总长减去多的那段，剩下的整份里还包括北岸的一份。' : '先求南岸长度。合计时，记得加上北岸本身。',
    ],
    '两岸共有 ' +
      (copies + 1) +
      ' 份，另外多 ' +
      extra +
      ' 米。' +
      (stage
        ? '（' + total + ' − ' + extra + '）÷ ' + (copies + 1) + ' = ' + unit + ' 米。'
        : unit + ' × ' + (copies + 1) + ' ＋ ' + extra + ' = ' + total + ' 米。'),
    (host) => {
      const bars = panel(host, 'bars')
      const tiles = '<i>1 份</i>'
      panel(bars, 'bar', '<b>北岸</b><div>' + tiles + '</div>')
      const row = panel(bars, 'bar', '<b>南岸</b><div></div>').querySelector('div')!
      const controls = panel(host, 'tools')
      let n = 0,
        tip = false
      const add = key(controls, '铺 1 份', () => {
        if (n < 5) n++
        paint()
      })
      const remove = key(controls, '撤 1 份', () => {
        if (n) n--
        paint()
      })
      const extraKey = key(controls, '接 ' + extra + ' 米', () => {
        tip = !tip
        paint()
      })
      function paint() {
        row.innerHTML = tiles.repeat(n) + (tip ? '<i class="hn-extra"><span>' + extra + '米</span></i>' : '')
        if (tip) row.querySelector<HTMLElement>('.hn-extra')!.style.width = (stage ? 50 : (100 * extra) / unit) + '%'
        add.disabled = n >= 5
        remove.disabled = n === 0
        extraKey.setAttribute('aria-pressed', String(tip))
        extraKey.textContent = (tip ? '撤' : '接') + ' ' + extra + ' 米'
      }
      paint()
      return all(
        () => n === copies || '一份代表整个北岸。南岸包含几份这样的长度？',
        () => tip || '整份铺完后，还差单独多出的那段。',
        field(
          host,
          stage ? '北岸' : '两岸总长',
          '米',
          stage ? unit : total,
          stage ? '总长要先减掉多出来的部分，再按两岸总份数平分。' : '北岸也占一份，加上两岸全部整份和多的那段。',
        ),
      )
    },
  )
}
// Visualise the player's own plan without filling in either answer or marking it correct.
function preview(host: HTMLElement, update: (a: number, b: number) => void) {
  const [a, b] = host.querySelectorAll('input')
  const read = (el: HTMLInputElement) => {
    const t = el.value.normalize('NFKC').trim()
    return /^\d{1,6}$/.test(t) ? Number(t) : 0
  }
  const render = () => update(read(a), read(b))
  a.addEventListener('input', render)
  b.addEventListener('input', render)
  render()
}
function prices(stage: number, seed: number): Job {
  const unit = 21 + ((seed * 7) % 32),
    n = 12 + (seed % 8),
    cost = unit * n,
    add = 2 + (seed % 5)
  return job(
    stage ? '一袋钱能装几盏灯' : '找回路灯的价签',
    stage
      ? '路灯每盏 ' +
          unit +
          ' 元。用 ' +
          cost +
          ' 元正好买完一批，再补 ' +
          add +
          ' 盏。算出第一批的数量和补货后的总价。'
      : n + ' 盏同款路灯一共 ' + cost + ' 元。先找回单价，再给另一条需要 ' + (n + add) + ' 盏灯的街算出预算。',
    [
      '先找已知的两个量。总价 = 单价 × 数量。',
      stage
        ? '第一批数量 = 总价 ÷ 单价。补货后把两批盏数相加，再乘单价。'
        : '单价 = 总价 ÷ 数量。第二条街的每一盏单价不变。',
    ],
    stage
      ? cost + ' ÷ ' + unit + ' = ' + n + ' 盏。两批共 ' + (n + add) + ' 盏，共付 ' + unit * (n + add) + ' 元。'
      : cost +
          ' ÷ ' +
          n +
          ' = ' +
          unit +
          ' 元，每盏 ' +
          unit +
          ' 元。另一条街需 ' +
          unit +
          ' × ' +
          (n + add) +
          ' = ' +
          unit * (n + add) +
          ' 元。',
    (host) => {
      receipt(
        host,
        '路灯采购单',
        stage ? unit + ' 元/盏 × ？盏 = ' + cost + ' 元' : '？元/盏 × ' + n + ' 盏 = ' + cost + ' 元',
        stage ? '追加 ' + add + ' 盏' : '新街 ' + (n + add) + ' 盏',
      )
      const check = all(
        stage
          ? field(host, '第一批', '盏', n, '先算第一批，不要把补货算进去。')
          : field(host, '每盏', '元', unit, '这里找一盏的价格，用总价除以数量。'),
        field(
          host,
          stage ? '两批共付' : '新街预算',
          '元',
          unit * (n + add),
          stage ? '记得把补货的费用加到第一批。' : '只算新街，用新街的数量乘单价。',
        ),
      )
      const avenue = panel(host, 'avenue')
      const lamps = panel(avenue, 'lamps')
      const note = panel(avenue, 'caption')
      preview(host, (first, total) => {
        const lights = stage ? first + add : n + add
        const price = stage ? unit : first
        const lit = price ? Math.floor(total / price) : 0
        lamps.innerHTML = ''
        if ((stage && !first) || lights > 30) {
          note.textContent = lights > 30 ? '第一批盏数太多，检查一下单位。' : '填上第一批盏数，试着点亮两批路灯。'
          return
        }
        for (let i = 0; i < lights; i++) {
          const lamp = document.createElement('i')
          if (i < lit) lamp.className = 'on'
          lamps.append(lamp)
        }
        note.textContent =
          total && price
            ? '按你的报价，预算够点亮 ' + Math.min(lit, lights) + ' 盏灯。'
            : '填好报价，试试能点亮多少盏路灯。'
      })
      return check
    },
  )
}
function discount(stage: number, seed: number): Job {
  const n = 14 + (seed % 10),
    price = 72 + ((seed * 11) % 25),
    cut = 5 + (seed % 6),
    fee = 20 + (seed % 12)
  const old = n * price,
    now = n * (price - cut) + (stage ? fee : -fee)
  return job(
    stage ? '包邮还是特价' : '挑选桥栏优惠',
    '采购 ' +
      n +
      ' 节桥栏。甲店每节 ' +
      price +
      ' 元，免运费。乙店每节便宜 ' +
      cut +
      ' 元，' +
      (stage ? '整单收 ' + fee + ' 元运费。' : '免运费，整单再减 ' + fee + ' 元。') +
      '算出乙店实付和比甲店省的钱。',
    [
      '整单的优惠或运费只算一次。先把每一节的单价减到特价。',
      stage
        ? '把乙店的运费加到特价总额上。用甲店的总价减去乙店实付。'
        : '先算特价总额，再减一次整单优惠。省下的钱等于两家实付之差。',
    ],
    '甲店 ' +
      old +
      ' 元。乙店（' +
      price +
      ' − ' +
      cut +
      '）× ' +
      n +
      (stage ? ' ＋ ' : ' − ') +
      fee +
      ' = ' +
      now +
      ' 元，省 ' +
      (old - now) +
      ' 元。',
    (host) => {
      receipt(
        host,
        '两店报价 · ' + n + ' 节',
        '甲　每节 ' + price + ' 元',
        '乙　每节少 ' + cut + ' 元，整单' + (stage ? '加' : '减') + fee + ' 元',
      )
      const check = all(
        field(host, '乙店实付', '元', now, '先乘节数，再把整单' + (stage ? '运费加上。' : '优惠减去。')),
        field(host, '乙店节省', '元', old - now, '请用甲店的总价减去乙店的实付金额。'),
      )
      const bill = panel(
        host,
        'bill',
        '<div><i></i><i></i></div><small>乙店实付 ＋ 省下的钱，能拼回甲店总价吗？</small>',
      )
      const [spend, save] = bill.querySelectorAll('i')
      preview(host, (paid, saved) => {
        spend.style.width = Math.min(100, (100 * paid) / old) + '%'
        save.style.width = Math.min(100, (100 * saved) / old) + '%'
        bill.classList.toggle('over', paid + saved > old)
      })
      return check
    },
  )
}
export function giftOrder(stage: number, seed: number) {
  const batch = 3 + ((seed + stage) % 4),
    groups = 2 + (seed % 4)
  const remainder = seed % batch
  const bonus = stage && seed % 3 !== 1 ? 2 : 1
  const need = groups * (batch + bonus) + remainder
  const paid = groups * batch + remainder
  return { batch, bonus, paid, need, groups }
}
function gifts(stage: number, seed: number): Job {
  const { batch, bonus, paid, need, groups } = giftOrder(stage, seed)
  const price = 6 + (seed % 9)
  return job(
    stage ? '花最少的钱摆满花坛' : '让赠品上车',
    '花店每买 ' +
      batch +
      ' 盆送 ' +
      bonus +
      ' 盆，赠品不再参加活动。' +
      (stage
        ? '工地至少需要 ' + need + ' 盆，每盆 ' + price + ' 元。最少买几盆，花多少钱？'
        : '付钱买了 ' + paid + ' 盆。给每一组配上赠品，算出最后拉回几盆。'),
    [
      '一整组里，付钱的是 ' + batch + ' 盆，实际拿到的是 ' + (batch + bonus) + ' 盆。',
      stage
        ? '按实际拿到的盆数分组。剩下不够一组的，每盆都要付钱。'
        : '按付钱的盆数分组。每满一组才送一盆，余下的单独算。',
    ],
    '付钱买 ' +
      paid +
      ' 盆，能分出 ' +
      groups +
      ' 个整组，获赠 ' +
      groups * bonus +
      ' 盆，实得 ' +
      need +
      ' 盆。' +
      (stage ? '花费 ' + paid + ' × ' + price + ' = ' + paid * price + ' 元。' : '赠品不能再凑一组。'),
    (host) => {
      const truck = panel(host, 'truck')
      const line = panel(truck, 'crates')
      for (let i = 0; i < (stage ? need : paid); i++) line.append(document.createElement('i'))
      const label = panel(truck, 'caption')
      const free = !stage && panel(truck, 'crates')
      let bundles = 0
      const controls = panel(truck, 'tools')
      const less = key(controls, '撤一组', () => {
        if (bundles > 0) bundles--
        paint()
      })
      const more = key(controls, '圈一组', () => {
        if (bundles < max) bundles++
        paint()
      })
      const span = stage ? batch + bonus : batch,
        max = Math.ceil((stage ? need : paid) / span)
      function paint() {
        less.disabled = bundles === 0
        more.disabled = bundles >= max
        label.textContent = (stage ? '目标 ' : '付钱买 ') + (stage ? need : paid) + ' 盆 · 已圈 ' + bundles + ' 组'
        if (free) free.innerHTML = '<i class="free"></i>'.repeat(Math.min(groups, bundles))
        Array.from(line.children).forEach((e, i) => {
          e.className = i < bundles * span ? (Math.floor(i / span) % 2 ? 'blue' : 'green') : ''
          if (stage && i < bundles * span && i % span >= batch) e.className = 'free'
        })
      }
      paint()
      const groupCheck: Check = () =>
        bundles === groups || (bundles < groups ? '还能再凑一组，别漏掉赠品。' : '最后一组够数吗？不满一组不赠送。')
      return stage
        ? all(
            groupCheck,
            field(host, '最少买', '盆', paid, '从要拿到的总盆数里扣掉赠品。'),
            field(host, '最少花', '元', paid * price, '赠品不用付钱。'),
          )
        : all(groupCheck, field(host, '共拉回', '盆', need, '把付钱的和赠送的盆数相加。'))
    },
  )
}
function mileage(stage: number, seed: number): Job {
  const low = 137 + ((seed * 23) % 170),
    duration = 2 + (seed % 4),
    speed = 45 + ((seed * 7) % 35),
    diff = duration * speed
  const start = stage ? low + diff : low,
    end = stage ? low : low + diff
  const hour = 7 + (seed % 4)
  return job(
    stage ? '沿公路返回' : '报出货车速度',
    '货车沿同一条公路一直' +
      (stage ? '往回开' : '向前开') +
      '，中途不停。读两块里程牌，算出这一段的路程和平均每小时行驶的千米数。',
    [
      '里程牌上的数是离公路起点的距离。两块牌之间走了多远，用大数减小数。',
      '用到达时间减出发时间。再用两块牌的里程差除以经过的小时数。',
    ],
    '行驶 ' +
      (low + diff) +
      ' − ' +
      low +
      ' = ' +
      diff +
      ' 千米，用了 ' +
      duration +
      ' 小时，平均速度 ' +
      diff +
      ' ÷ ' +
      duration +
      ' = ' +
      speed +
      ' 千米/时。',
    (host) => {
      route(host, hour + ' 时', start + ' 千米', hour + duration + ' 时', end + ' 千米')
      const check = all(
        field(host, '行驶路程', '千米', diff, '两个里程牌指向同一个公路起点，取它们的差。'),
        field(host, '平均速度', '千米/时', speed, '先算经过几小时。路程除以经过的时间，不能直接除以到达时刻。'),
      )
      const track = panel(host, 'road')
      const lane = panel(track, 'lane', '<i></i>')
      panel(track, 'caption', '每小时一段，按你填的速度和路程试跑。')
      const truck = lane.querySelector('i')!
      lane.style.setProperty('--hours', String(duration))
      preview(host, (distance, v) => {
        const fraction = distance ? (v * duration) / distance : 0
        truck.style.left = Math.min(fraction, 1) * 100 + '%'
        lane.classList.toggle('over', fraction > 1)
      })
      return check
    },
  )
}
function route(host: HTMLElement, depart: string, start: string, arrive: string, end: string) {
  return panel(
    host,
    'route',
    '<div><b>' +
      depart +
      '</b><span>' +
      start +
      '</span></div><i>→</i><div><b>' +
      arrive +
      '</b><span>' +
      end +
      '</span></div>',
  )
}
function sailing(stage: number, seed: number): Job {
  const speed = 16 + ((seed * 7) % 18),
    duration = 3 + (seed % 5),
    pause = 1 + (seed % 2),
    start = 6 + (seed % 5),
    end = start + duration + pause,
    distance = speed * duration
  return job(
    stage ? '赶上灯会开场' : '算出开闸时刻',
    '运砂船 ' +
      start +
      ' 时出发，行驶速度为 ' +
      speed +
      ' 千米/时。中途停靠 ' +
      pause +
      ' 小时。' +
      (stage
        ? end + ' 时到达。船实际行驶了多久，航程多远？'
        : '航程 ' + distance + ' 千米。船实际行驶了多久，当天几时到达？'),
    [
      '先区分实际行驶时间和从出发到到达的总时间。停靠时船没有前进。',
      stage
        ? '总用时减去停靠时间，再用速度乘实际行驶时间。'
        : '路程除以速度得到实际行驶时间。再从出发时刻往后数，别漏掉停靠时间。',
    ],
    stage
      ? '实际行驶 ' +
          end +
          ' − ' +
          start +
          ' − ' +
          pause +
          ' = ' +
          duration +
          ' 小时，航程 ' +
          speed +
          ' × ' +
          duration +
          ' = ' +
          distance +
          ' 千米。'
      : '实际行驶 ' +
          distance +
          ' ÷ ' +
          speed +
          ' = ' +
          duration +
          ' 小时，' +
          start +
          ' ＋ ' +
          duration +
          ' ＋ ' +
          pause +
          ' = ' +
          end +
          '，当天 ' +
          end +
          ' 时到达。',
    (host) => {
      route(
        host,
        start + ' 时',
        speed + ' 千米/时',
        stage ? end + ' 时' : '？时',
        stage ? '航程 ？' : distance + ' 千米',
      )
      const check = all(
        field(host, '实际行驶', '小时', duration, '船靠岸的时间不算在实际行驶时间里。'),
        stage
          ? field(host, '航程', '千米', distance, '只用航行的小时数乘速度。')
          : field(host, '当天到达', '时', end, '在出发时刻上加行驶时间和停靠时间，填 24 时制。'),
      )
      const hours = panel(host, 'road')
      const ticks = panel(hours, 'ticks')
      const note = panel(hours, 'caption')
      preview(host, (travel) => {
        ticks.innerHTML = ''
        note.textContent = travel > 13 ? '实际行驶时间太长，再看看题目。' : '每格一小时。蓝色表示航行，黄色表示停靠。'
        if (travel > 13) return
        for (let i = 0; i < travel + pause; i++) {
          const tick = document.createElement('i')
          const stop = i >= Math.ceil(travel / 2) && i < Math.ceil(travel / 2) + pause
          if (stop) tick.className = 'stop'
          tick.textContent = stop ? '停' : '航'
          ticks.append(tick)
        }
      })
      return check
    },
  )
}
const makers = [
  abacus,
  places,
  compare,
  rewrite,
  round,
  compose,
  digitGate,
  mental,
  (stage: number, seed: number) => multiplication(false, stage, seed),
  (stage: number, seed: number) => multiplication(true, stage, seed),
  compareProduct,
  extension,
  estimate,
  model,
  prices,
  discount,
  gifts,
  mileage,
  sailing,
]
export const numberJob: Maker = (group, stage, seed) => makers[group](stage, seed)
