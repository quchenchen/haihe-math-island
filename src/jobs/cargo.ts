import { choices, numberField, rng, type Job, type Maker } from './types.ts'

export const cargoGroups = ['口算估算', '竖式部分积', '因数含零', '积的变化', '最大积']

function panel(host: HTMLElement, kind = '', content = '') {
  const board = document.createElement('div')
  board.className = 'num-board num-cargo ' + kind
  board.innerHTML = content
  host.append(board)
  return board
}
function button(host: HTMLElement, label: string, act: () => void, name = label) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'num-key'
  el.setAttribute('aria-label', name)
  el.textContent = label
  el.onclick = act
  host.append(el)
  return el
}
function answer(host: HTMLElement, label: string, unit: string, goal: number, error: string) {
  const read = numberField(host, label, unit)
  return () => (Number.isNaN(read()) ? '“' + label + '”还没有填好。' : read() === goal || error)
}
function checkAll(...steps: (() => string | true)[]) {
  return () => {
    for (const step of steps) {
      const result = step()
      if (result !== true) return result
    }
    return true as const
  }
}
function counter(host: HTMLElement, label: string, max: number, init = 0, step = 1) {
  let value = init
  const row = document.createElement('div')
  row.className = 'num-counter'
  host.append(row)
  const less = button(row, '−', () => set(-step), label + '减' + step)
  const text = document.createElement('span')
  row.append(text)
  const more = button(row, '＋', () => set(step), label + '加' + step)
  const rack = document.createElement('div')
  rack.className = 'num-rack'
  host.append(rack)
  function set(delta: number) {
    value += delta
    less.disabled = value <= 0
    more.disabled = value >= max
    text.innerHTML = label + ' <b>' + value + '</b>'
    rack.innerHTML = '<i></i>'.repeat(value / step)
  }
  set(0)
  return () => value
}

function mental(stage: number, seed: number): Job {
  const pick = rng(9177 * seed)
  if (stage === 0) {
    const one = pick(11, 19) * 10,
      batches = pick(3, 7)
    const total = one * batches * 10
    return {
      title: '十包装一筐',
      prompt: '每包 ' + one + ' 枚邮票，10 包装满一筐。把 ' + batches * 10 + ' 包全装好，再算总枚数。',
      hints: [
        '每添一筐，架上就多 10 包。',
        '每筐有 ' + one * 10 + ' 枚。先算 ' + one / 10 + ' × ' + batches + '，再想想要添几个 0。',
      ],
      why: one + ' × ' + batches * 10 + ' = ' + total + '。也可以先算一筐，再乘筐数。',
      mount(host) {
        const rack = panel(host)
        const added = counter(rack, '已装筐数', 9)
        const check = answer(host, '邮票总数', '枚', total, '每筐有 10 包，别漏掉每包的枚数。')
        return () => (added() !== batches ? '你装了 ' + added() * 10 + ' 包。看看订单要几包。' : check())
      },
    }
  }
  const a = pick(2, 6) * 100,
    b = pick(2, 6) * 10
  if (stage === 1) {
    const x = a + (seed % 2 ? -3 : 7),
      y = b + (seed % 2 ? 2 : -1)
    return {
      title: '雾里的估货牌',
      prompt: '每箱 ' + x + ' 件，共 ' + y + ' 箱。点黄牌，把两个数分别四舍五入到百位和十位，再估一估。',
      hints: ['前一个数看十位，后一个数看个位。', '估出的两个数都是整百、整十。先乘前面的数，再添 3 个 0。'],
      why: x + ' × ' + y + ' ≈ ' + a + ' × ' + b + ' = ' + a * b + '，约有 ' + a * b + ' 件。',
      mount(host) {
        const line = panel(host, 'num-scale')
        const values = [a + 100, b - 10]
        ;[a, b].forEach((n, i) => {
          const step = i ? 10 : 100
          if (i) line.append(' × ')
          const btn = button(
            line,
            String(values[i]),
            () => {
              values[i] = values[i] === n + step ? n - step : values[i] + step
              btn.textContent = String(values[i])
              btn.setAttribute('aria-label', (i ? '整十数' : '整百数') + values[i])
            },
            (i ? '整十数' : '整百数') + values[i],
          )
        })
        const check = answer(host, '约有', '件', a * b, '选的整百数和整十数都对了，再算一次它们的积。')
        return () =>
          values[0] !== a
            ? '哪个整百数离 ' + x + ' 最近？'
            : values[1] !== b
              ? '哪个整十数离 ' + y + ' 最近？'
              : check()
      },
    }
  }
  // Exact and estimated totals intentionally straddle the load limit.
  const x = a + (seed % 2 ? 2 : -2),
    y = b + (seed % 2 ? -1 : 1)
  const cap = a * b,
    total = x * y
  return {
    title: '最后一艘货船',
    prompt: '每箱 ' + x + ' 千克，共 ' + y + ' 箱，货船限载 ' + cap + ' 千克。估起来差不多，到底能一次运走吗？',
    hints: [
      '按整百、整十估算刚好接近限载量，需要精确算一遍。',
      '算出 ' + x + ' × ' + y + ' 的准确值，再和 ' + cap + ' 比较。',
    ],
    why:
      '估算约 ' +
      cap +
      ' 千克，实际 ' +
      total +
      ' 千克，' +
      (total <= cap ? '还可装 ' : '超出 ') +
      Math.abs(cap - total) +
      ' 千克。',
    mount(host) {
      const weight = answer(host, '实际总重', '千克', total, '这次要知道准确重量，别只填估算值。')
      const choice = choices(host, ['可以一次运走', '要分两次运'])
      return checkAll(weight, () =>
        choice() < 0
          ? '还要帮船长决定怎么运。'
          : choice() === Number(total > cap) || '限载是最多能装的重量，不能超过它。',
      )
    },
  }
}

export function splitProduct(x: number, y: number) {
  return { ones: x * (y % 10), tens: x * (y - (y % 10)), product: x * y }
}
function vertical(stage: number, seed: number): Job {
  const pick = rng(seed * 2129)
  const x = seed === 1 ? (stage === 2 ? 115 : 126) : pick(112, 238)
  const y = seed === 1 ? 24 : pick(2, 5) * 10 + pick(2, 7)
  const singles = y % 10,
    tens = y - singles,
    rows = tens / 10
  const { ones, tens: crates, product } = splitProduct(x, y)
  const why =
    x + ' × ' + singles + ' = ' + ones + '，' + x + ' × ' + tens + ' = ' + crates + '，合起来 ' + product + '。'
  if (stage === 0)
    return {
      title: '吊机分两批',
      prompt: '每箱 ' + x + ' 件，共 ' + y + ' 箱。每排 10 箱，先吊整排，再吊剩下的散箱。整排那一批有多少件？',
      hints: [
        '把箱数拆成几十和几。散箱要少于 10 箱。',
        '一整排有 ' + x + ' × 10 件，整排那一批共有 ' + rows + ' 排。',
      ],
      why,
      mount(host) {
        const deck = panel(host, 'num-deck')
        const rowsIn = counter(deck, '整排', 6),
          singlesIn = counter(deck, '散箱', 9)
        const check = answer(host, '整排这批', '件', crates, '只算整排，不加散箱。别把排数当成箱数。')
        return () =>
          rowsIn() * 10 + singlesIn() !== y
            ? '现在共吊了 ' + (rowsIn() * 10 + singlesIn()) + ' 箱。每排 10 箱。'
            : check()
      },
    }
  if (stage === 1)
    return {
      title: '把竖式推回原位',
      prompt: '竖式第二行乘积被挤歪了。左右移动这一行，让它和数位对齐，再合计总件数。',
      hints: [
        '第二行是乘十位上的 ' + rows + '，这表示 ' + tens + ' 箱。',
        '让 ' + crates / 10 + ' 的最后一位对齐十位，空出的个位相当于 0。',
      ],
      why: '第二行写的 ' + crates / 10 + ' 代表 ' + crates + '。' + why,
      mount(host) {
        const sheet = panel(
          host,
          'num-math',
          '<div><span>' + x + '</span><span>× ' + y + '</span><span>' + ones + '</span><strong></strong></div>',
        )
        const row = sheet.querySelector('strong')!
        const nav = panel(host, 'num-shift')
        let offset = 0
        const left = button(nav, '← 左移', () => slide(1))
        const right = button(nav, '右移 →', () => slide(-1))
        function slide(dx: number) {
          offset += dx
          row.innerHTML = String(crates / 10) + '<i>' + '0'.repeat(offset) + '</i>'
          left.disabled = offset === 2
          right.disabled = offset === 0
        }
        slide(0)
        const check = answer(host, '合计', '件', product, '第二行已经对齐，把两行表示的件数相加。')
        return () =>
          offset !== 1 ? '第二行现在表示 ' + (crates / 10) * 10 ** offset + ' 件。想想十位上的数表示几箱。' : check()
      },
    }
  return {
    title: '车队夜间送货',
    prompt: y + ' 辆车，每辆运 ' + x + ' 袋。先记下整十辆车运的袋数，再报出整个车队的总数。',
    hints: [
      '把车数分成 ' + tens + ' 辆和 ' + singles + ' 辆。',
      '第二个部分积是 ' + x + ' × ' + tens + '。总数还要加上剩下 ' + singles + ' 辆运的袋数。',
    ],
    why,
    mount(host) {
      return checkAll(
        answer(host, '整十辆车', '袋', crates, '只算整十辆车，记得把十位乘出的数左移一位。'),
        answer(host, '全部车辆', '袋', product, '整十辆车对了，还要算上剩下几辆车的货。'),
      )
    },
  }
}

function zeros(stage: number, seed: number): Job {
  const pick = rng(seed * 19913)
  if (stage === 0) {
    const h = pick(2, 6),
      u = pick(2, 9),
      x = h * 100 + u,
      y = pick(12, 49)
    const left = h * 100,
      total = x * y
    const options = [h * 10 + ' + ' + u, left + ' + ' + u * 10, left + ' + ' + u]
    const offset = (seed - 1) % 3
    options.push(...options.splice(0, offset))
    return {
      title: '空着的十位货架',
      prompt: '每车运 ' + x + ' 箱，共 ' + y + ' 车。选出正确的拆法，再算一共运了多少箱。',
      hints: [
        '十位的 0 占着位置，' + h + ' 在百位上。',
        '分别算 ' + left + ' × ' + y + ' 和 ' + u + ' × ' + y + '，别漏了任何一摞。',
      ],
      why: x + ' = ' + left + ' + ' + u + '，两部分是 ' + left * y + ' 箱和 ' + u * y + ' 箱，共 ' + total + ' 箱。',
      mount(host) {
        const split = choices(host, options)
        const totalField = answer(host, '一共运了', '箱', total, '先算整百箱这一部分，再加个位这一部分。')
        return () => (split() !== 2 - offset ? '把选的两个数加起来，能还原成 ' + x + ' 吗？' : totalField())
      },
    }
  }
  if (stage === 1) {
    const [x, y] = [
      [250, 40],
      [150, 60],
      [120, 50],
      [350, 80],
    ][(seed - 1) % 4]
    const base = (x * y) / 100
    return {
      title: '补回漏印的 0',
      prompt:
        '货单上只印了 ' +
        x / 10 +
        ' × ' +
        y / 10 +
        ' 的结果。用加减键修成 ' +
        x +
        ' × ' +
        y +
        ' 的积，再数末尾有几个 0。',
      hints: [
        '两个因数的末尾各拿掉了一个 0，积要补回几个 0？',
        '原来 ' + base + ' 末尾也有 0。数一数修好后所有连续的 0。',
      ],
      why:
        x / 10 +
        ' × ' +
        y / 10 +
        ' = ' +
        base +
        '，补回 2 个 0 得 ' +
        x * y +
        '，末尾共有 ' +
        trailingZeros(x * y) +
        ' 个 0。',
      mount(host) {
        const board = panel(host, 'num-counter')
        let added = 0
        const less = button(board, '− 0', () => set(-1), '去掉一个零')
        const result = document.createElement('strong')
        board.append(result)
        const more = button(board, '＋ 0', () => set(1), '添一个零')
        function set(dx: number) {
          added += dx
          result.innerHTML = base + '<i>' + '0'.repeat(added) + '</i>'
          less.disabled = added === 0
          more.disabled = added === 4
        }
        set(0)
        const check = answer(host, '末尾共有', '个 0', trailingZeros(x * y), '原来乘出的数末尾也有 0，要一起数进去。')
        return () => (added === 2 ? check() : '把两个因数里暂时拿掉的 0 都补回来，数量要刚好。')
      },
    }
  }
  const [x, y] = [
    [105, 60],
    [205, 40],
    [304, 50],
    [125, 80],
    [408, 70],
  ][(seed - 1) % 5]
  const product = x * y
  return {
    title: '封箱机的密码',
    prompt: '每盒 ' + x + ' 粒种子，装 ' + y + ' 盒。密码由总粒数和它末尾连续的 0 的个数组成。',
    hints: [
      '先算 ' + x + ' × ' + y / 10 + '。中间的 0 占位，别漏掉。',
      '最后把乘整十数的 0 补上，从积的个位往左数连续的 0。',
    ],
    why:
      x +
      ' × ' +
      y / 10 +
      ' = ' +
      product / 10 +
      '。再把这个积乘 10，得到 ' +
      x +
      ' × ' +
      y +
      ' = ' +
      product +
      '，末尾连续有 ' +
      trailingZeros(product) +
      ' 个 0。',
    mount(host) {
      return checkAll(
        answer(host, '种子总数', '粒', product, '乘整十数时，个位别忘了占位。'),
        answer(host, '末尾共有', '个 0', trailingZeros(product), '只数积的末尾，从右往左数到第一个非零数字就停。'),
      )
    },
  }
}

export function trailingZeros(n: number) {
  return String(n).match(/0+$/)?.[0].length ?? 0
}
function factors(stage: number, seed: number): Job {
  const pick = rng(seed * 27081)
  const each = pick(11, 18) * 10,
    trucks = pick(5, 9) * 2,
    total = each * trucks
  const times = pick(2, 4)
  if (stage === 0)
    return {
      title: '给车队加挂车厢',
      prompt:
        '原有 ' +
        trucks +
        ' 节车厢，装 ' +
        total +
        ' 箱。每节装得一样多。每次加挂同样一组，让车厢总数变为 ' +
        trucks * times +
        ' 节。',
      hints: ['每添一组，就多 ' + trucks + ' 节车厢。', '车厢数变成原来的几倍，总箱数也变成原来的几倍。'],
      why:
        trucks * times +
        ' 节是 ' +
        trucks +
        ' 节的 ' +
        times +
        ' 倍，能装 ' +
        total +
        ' × ' +
        times +
        ' = ' +
        total * times +
        ' 箱。',
      mount(host) {
        const board = panel(host, 'num-train')
        const cars = counter(board, '车厢总数', trucks * 5, trucks, trucks)
        const check = answer(host, '现在能运', '箱', total * times, '车厢够了，把原来的总箱数乘车队的组数。')
        return () => (cars() === trucks * times ? check() : '每次加挂 ' + trucks + ' 节，把车厢调到订单需要的节数。')
      },
    }
  if (stage === 1) {
    const more = seed % 2 ? 3 : 4
    return {
      title: '账房把倍数加了',
      prompt:
        '原来每天运 ' +
        total +
        ' 箱。现在车数变成原来的 ' +
        more +
        ' 倍，每车箱数变成 2 倍。账房把倍数相加了，请修好两处。',
      hints: ['先只改变车数，货量变成原来的几倍？', '把刚才的货量再乘 2，两次变化要连乘。'],
      why:
        '现在每天运 ' + total + ' × ' + more + ' × 2 = ' + total * more * 2 + ' 箱，是原来的 ' + more * 2 + ' 倍。',
      mount(host) {
        panel(host, 'num-error', '旧账　<s>' + more + ' ＋ 2 ＝ ' + (more + 2) + ' 倍</s>')
        return checkAll(
          answer(host, '实际变为', '倍', more * 2, '两次变化是先乘一次，再乘一次。'),
          answer(host, '现在每天', '箱', total * more * 2, '倍数对了，把原来的箱数乘这个倍数。'),
        )
      },
    }
  }
  const divisor = seed % 2 ? 2 : 3,
    ships = divisor * pick(6, 12)
  return {
    title: '换船不减货',
    prompt:
      '原有 ' +
      ships +
      ' 艘小船，每艘运 ' +
      each +
      ' 箱。换成 ' +
      ships / divisor +
      ' 艘大船，货量不变，平均每艘运多少箱？',
    hints: ['新船的数量和原来相比，几艘小船换成一艘大船？', '每艘大船要接下 ' + divisor + ' 艘小船的货。'],
    why:
      '船数除以 ' +
      divisor +
      '，每船箱数乘 ' +
      divisor +
      '。' +
      ships / divisor +
      ' × ' +
      each * divisor +
      ' 仍是 ' +
      ships * each +
      ' 箱。',
    mount(host) {
      panel(host, 'num-track', '<b>' + ships + ' 艘</b><span>总量不变</span><b>' + ships / divisor + ' 艘</b>')
      return answer(host, '每艘大船', '箱', each * divisor, '把你填的箱数乘大船的艘数，总货量和原来一样吗？')
    },
  }
}

type Pair = [number, number]
export function pairAt(cards: number[]): Pair | null {
  if (cards.length !== 5 || !cards[0] || !cards[3]) return null
  return [100 * cards[0] + 10 * cards[1] + cards[2], 10 * cards[3] + cards[4]]
}
// Exhaustive search is tiny (5! arrangements). Keep every tie, including ones with
// a zero transferred from the three-digit factor to a different pair of digits.
export function bestProducts(digits: number[]) {
  let max = -1,
    count = 0
  const pairs: Pair[] = []
  function walk(prefix: number[], left: number[]) {
    if (left.length) {
      left.forEach((d, i) =>
        walk(
          [...prefix, d],
          left.filter((_, j) => i !== j),
        ),
      )
      return
    }
    const pair = pairAt(prefix)
    if (!pair) return
    count++
    const product = pair[0] * pair[1]
    if (product < max) return
    if (product > max) pairs.length = 0
    max = product
    pairs.push(pair)
  }
  walk([], digits)
  return { max, pairs, count }
}

function cardsGame(stage: number, seed: number): Job {
  const hands =
    stage === 2
      ? [
          [1, 2, 4, 7, 8],
          [1, 3, 5, 6, 9],
          [1, 4, 5, 7, 9],
          [2, 3, 4, 6, 7],
        ]
      : [
          [0, 2, 3, 4, 5],
          [0, 1, 3, 6, 8],
          [0, 2, 5, 7, 9],
          [0, 3, 4, 5, 8],
        ]
  const digits = hands[(seed - 1) % hands.length]
  const { max, pairs } = bestProducts(digits)
  const text = (p: Pair) => p.join(' × ')
  const why =
    pairs.map(text).join(' 和 ') +
    ' 的积' +
    (pairs.length > 1 ? '都' : '') +
    '是 ' +
    max +
    '。' +
    (stage < 2
      ? '把末尾的 0 换给另一个两位数，积仍是这两个两位数相乘的 10 倍。'
      : '最大的两张牌分开，分别占两个因数的最高位。')
  const list = digits.join('、')
  if (stage === 0)
    return {
      title: '换牌装最多的货',
      prompt: '点两块木牌交换位置。三位数乘两位数，每块用一次，首位不能放 0。试着让积最大！',
      hints: [
        '先把两块大牌分放在百位和另一个数的十位。',
        '再试着让两个因数的前两位接近。比较每次换牌的积，0 放末尾也能很有用。',
      ],
      why,
      mount(host) {
        const board = panel(host)
        const tiles = panel(board, 'num-tiles')
        const cards = [digits[1], digits[2], digits[0], digits[3], digits[4]]
        let chosen = -1,
          previous = ''
        const buttons = cards.map((_, i) => {
          if (i === 3) tiles.append('×')
          return button(tiles, '', () => {
            if (chosen === -1) chosen = i
            else {
              const last = pairAt(cards)
              if (last && chosen !== i) previous = text(last) + ' = ' + last[0] * last[1]
              ;[cards[chosen], cards[i]] = [cards[i], cards[chosen]]
              chosen = -1
            }
            paint()
          })
        })
        const display = panel(board, 'num-tally')
        display.setAttribute('aria-live', 'polite')
        function paint() {
          buttons.forEach((el, i) => {
            el.textContent = String(cards[i])
            el.setAttribute('aria-label', '第' + (i + 1) + '张，' + cards[i])
            el.setAttribute('aria-pressed', String(chosen === i))
          })
          const p = pairAt(cards)
          const result = p ? text(p) + ' = ' + p[0] * p[1] : '0 不能放在首位'
          display.innerHTML = '<strong>' + result + '</strong><small>上次　' + (previous || '还没交换') + '</small>'
        }
        paint()
        return () => {
          const p = pairAt(cards)
          if (!p) return '把 0 和别的牌交换，两个因数的首位都不能是 0。'
          const total = p[0] * p[1]
          return total === max || '刚好能装 ' + total + ' 件。还有更大的积，换两张牌再试试。'
        }
      },
    }
  if (stage === 1) {
    const known = pairs[0]
    return {
      title: '并排的两张冠军单',
      prompt: '船长说最大积只有下面这一种摆法。用 ' + list + ' 各一次，找到另一种同样大的摆法。',
      hints: ['把三位数末尾的 0 暂时拿掉，看看剩下哪两个两位数。', '交换这两个两位数的位置，再给左边的数补一个 0。'],
      why,
      mount(host) {
        panel(host, 'num-ticket', text(known) + ' = ' + max)
        const first = numberField(host, '新三位数'),
          second = numberField(host, '新两位数')
        const [a, b] = host.querySelectorAll('input')
        const comparison = panel(host, 'num-race', '<div>船长</div><div>你</div>')
        const meters = [...comparison.children]
        function update() {
          const x = first(),
            y = second()
          const current = x >= 100 && x <= 999 && y >= 10 && y <= 99 ? x * y : 0
          for (const [i, n] of [max, current].entries()) {
            const line = document.createElement('i')
            line.style.width = (100 * n) / Math.max(max, current) + '%'
            meters[i].replaceChildren(i ? '你' : '船长', line)
          }
        }
        a.addEventListener('input', update)
        b.addEventListener('input', update)
        update()
        return () => {
          const x = first(),
            y = second()
          if (
            a.value.trim().length !== 3 ||
            b.value.trim().length !== 2 ||
            !(x >= 100 && x <= 999 && y >= 10 && y <= 99)
          )
            return '左边要三位数，右边要两位数，首位不能是 0。'
          if ((String(x) + y).split('').sort().join('') !== digits.join('')) return '每张数字牌只能用一次。'
          if (x === known[0] && y === known[1]) return '这是船长的摆法，试试把末尾的 0 换给另一个因数。'
          return x * y === max || '这张单能运 ' + x * y + ' 件，和原来的单子还差 ' + (max - x * y) + ' 件。'
        }
      },
    }
  }
  return {
    title: '新仓库的五把钥匙',
    prompt: '这次没有 0。依次点五把钥匙，拼成三位数乘两位数。积要最大，还要自己算出积。点已用的钥匙可以收回。',
    hints: [
      '百位和另一个数的十位最关键，让最大的两个数字各占一个。',
      '把较大的剩余数字优先给开头较小的数，试试两种分配。最后别忘了算积。',
    ],
    why,
    mount(host) {
      const board = panel(host)
      const slots = panel(board, 'num-ticket'),
        tiles = panel(board, 'num-tiles')
      const placed: number[] = []
      const buttons = digits.map((d) =>
        button(tiles, String(d), () => {
          const i = placed.indexOf(d)
          if (i < 0) placed.push(d)
          else placed.splice(i, 1)
          paint()
        }),
      )
      function paint() {
        slots.textContent = (placed.join('') + '□□□□□').slice(0, 5).replace(/^(.{3})/, '$1 × ')
        buttons.forEach((el, i) => el.setAttribute('aria-pressed', String(placed.includes(digits[i]))))
      }
      paint()
      const total = numberField(host, '最大积')
      return () => {
        const p = pairAt(placed)
        if (!p) return '五把钥匙都要放进锁孔。'
        const value = p[0] * p[1]
        if (value !== total()) return '先核对当前的乘法，' + text(p) + ' 等于几？'
        return value === max || '积算对了。还有更大的积，试试调换数位。'
      }
    },
  }
}
export const cargo: Maker = (group, stage, seed) => [mental, vertical, zeros, factors, cardsGame][group](stage, seed)
