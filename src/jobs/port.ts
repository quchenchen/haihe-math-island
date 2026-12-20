import { choices, numberField, rng, type Job, type Maker } from './types.ts'

export const portGroups = ['读准刻度', '画整格和半格', '合计与相差', '读懂双条图']
const docks = ['直沽', '棉三', '金茂']
type Roll = ReturnType<typeof rng>
function job(title: string, prompt: string, hints: Job['hints'], why: string, mount: Job['mount']): Job {
  return { title, prompt, hints, why, mount }
}

function add(host: HTMLElement, name: string, html = '') {
  const el = document.createElement('div')
  el.className = 'life-' + name
  el.innerHTML = html
  host.append(el)
  return el
}
function button(host: HTMLElement, label: string, content: string) {
  const el = document.createElement('button')
  el.type = 'button'
  el.setAttribute('aria-label', label)
  el.textContent = content
  host.append(el)
  return el
}
function shift<T>(items: T[], start: number) {
  return [...items.slice(start), ...items.slice(0, start)]
}

type Graph = {
  names?: string[]
  legend?: [string, string]
  hideOdd?: boolean
  draw?: boolean
  half?: boolean
  select?: number
  topic?: string
}

// Store heights in whole people, not CSS pixels or display cells. Both series share
// the same zero and the same six equally spaced intervals.
function graph(host: HTMLElement, unit: number, values: number[][], options: Graph = {}) {
  const names = options.names ?? docks
  const root = add(host, 'graph')
  const caption = add(root, 'caption')
  add(caption, 'topic', options.topic ?? '候船人数（人）')
  if (options.legend) options.legend.forEach((n, i) => add(caption, 'key', `<i class="life-ink${i}"></i>${n}`))
  const lines = add(root, 'plot')
  for (let i = 0; i <= 6; i++) {
    const line = add(lines, 'line', `<span>${options.hideOdd && i % 2 ? '?' : i * unit}</span>`)
    line.style.bottom = (i * 100) / 6 + '%'
  }
  const controls = add(root, 'names')
  const selected: number[] = []
  const step = options.half ? unit / 2 : unit
  const labels: HTMLElement[] = [],
    keys: HTMLButtonElement[] = [],
    fills: HTMLElement[][] = []
  const heights = values.map((col) => [...col])
  const limits: { down: HTMLButtonElement; up: HTMLButtonElement; output: HTMLElement }[] = []
  function paint() {
    heights.forEach((group, i) => {
      const active = selected.includes(i)
      if (options.select) keys[i].setAttribute('aria-pressed', String(active))
      labels[i].classList.toggle('life-marked', active)
      group.forEach((n, j) => {
        const bar = fills[i][j]
        bar.style.height = (n * 100) / (6 * unit) + '%'
        bar.setAttribute('aria-label', `${names[i]}${options.legend?.[j] ?? ''}，${n / unit} 格`)
      })
      if (options.draw) {
        const { down, up, output } = limits[i],
          n = group[0]
        down.disabled = n <= 0
        up.disabled = n >= 6 * unit
        output.textContent = n % unit ? (n < unit ? '半格' : Math.floor(n / unit) + '格半') : n / unit + '格'
      }
    })
  }
  names.forEach((name, i) => {
    const lane = add(lines, 'lane')
    labels.push(lane)
    fills[i] = heights[i].map((_, j) => {
      const fill = add(lane, 'fill')
      fill.classList.add('life-ink' + j)
      fill.setAttribute('role', 'img')
      return fill
    })
    const foot = add(controls, 'column')
    if (options.select) {
      const pick = button(foot, '选取' + name, name)
      pick.className = 'life-pick'
      const click = () => {
        const at = selected.indexOf(i)
        if (at === -1) {
          if (selected.length === options.select) selected.shift()
          selected.push(i)
        } else selected.splice(at, 1)
        paint()
      }
      pick.onclick = click
      keys.push(pick)
      lane.onclick = click
      lane.classList.add('life-selectable')
    } else add(foot, 'dock', name)
    if (options.draw) {
      const output = add(foot, 'measure')
      output.setAttribute('aria-live', 'polite')
      const pair = add(foot, 'pair')
      const stepName = options.half ? '半格' : '一格'
      const down = button(pair, name + '减' + stepName, '−'),
        up = button(pair, name + '加' + stepName, '＋')
      limits.push({ down, up, output })
      function set(n: number) {
        heights[i][0] = Math.min(6 * unit, Math.max(0, n))
        paint()
      }
      down.onclick = () => set(heights[i][0] - step)
      up.onclick = () => set(heights[i][0] + step)
      lane.classList.add('life-canvas')
      lane.onclick = (event) => {
        const rect = lane.getBoundingClientRect()
        if (rect.height > 0) set(Math.round(((rect.bottom - event.clientY) * 6 * unit) / (rect.height * step)) * step)
      }
    }
  })
  paint()
  return {
    picks: () => [...selected],
    read: () => heights.map((a) => a[0]),
    set: (n: number[]) => {
      n.forEach((v, i) => (heights[i][0] = v))
      paint()
    },
  }
}

function readScale(stage: number, roll: Roll): Job {
  const u = roll(2, 5) * 2
  if (stage === 0) {
    const heights = shift([3, 5, 2], roll(0, 2)),
      i = heights.indexOf(5)
    return job(
      '找回消失的刻度',
      `统计牌有几个数字被雨水冲掉了。每格表示多少人？${docks[i]}有多少人在等船？`,
      ['从 0 数到第一个看得清的数字，中间隔了几格？', '把这个数字平均分到两格，再数目标直条的高度。'],
      `从 0 到 ${2 * u} 有两格，所以每格代表 ${u} 人。${docks[i]}有 5 格，共 ${5 * u} 人。`,
      (host) => {
        graph(
          host,
          u,
          heights.map((h) => [h * u]),
          { hideOdd: true },
        )
        const scale = numberField(host, '每格', '人'),
          n = numberField(host, docks[i], '人')
        return () =>
          scale() !== u
            ? '从 0 到第二格的数字要平均分成两份。'
            : n() === 5 * u || '每格读对了。再数一遍从 0 到条顶一共有几格。'
      },
    )
  }
  if (stage === 1) {
    const reverse = roll(0, 1) === 1,
      heights = reverse ? [3, 4] : [4, 3],
      units = reverse ? [2 * u, u] : [u, 2 * u],
      winner = reverse ? 0 : 1
    return job(
      '哪张牌人更多',
      '两站用的刻度不同。小津说条越长就一定人越多。点选人数多的站，再求相差多少人。',
      ['先读两张牌各自的每格人数。', '每张牌的格数乘它自己的每格人数，再比较。'],
      `长条是 4×${u}＝${4 * u} 人，短条是 3×${2 * u}＝${6 * u} 人。${docks[winner]}多 ${2 * u} 人。`,
      (host) => {
        const box = add(host, 'strips')
        const cards = heights.map((h, i) => {
          const b = button(box, `${docks[i]}，${h} 格，每格 ${units[i]} 人`, '')
          b.setAttribute('aria-pressed', 'false')
          b.innerHTML = `<span>${docks[i]}　每格 ${units[i]} 人</span><span class="life-cells">${Array.from({ length: 5 }, (_, j) => `<i class="${j < h ? 'life-ink0' : ''}"></i>`).join('')}</span>`
          return b
        })
        let selected = -1
        cards.forEach(
          (b, i) =>
            (b.onclick = () => {
              selected = i
              cards.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)))
            }),
        )
        const diff = numberField(host, '相差', '人')
        return () =>
          selected !== winner
            ? '先点人数多的那张牌。格子的大小相同，每格人数却不同。'
            : diff() === 2 * u || '站选对了，用两站的实际人数相减。'
      },
    )
  }
  const target = roll(2, 4)
  const rows = shift([1, 5, target], roll(0, 2)),
    middle = rows.indexOf(target)
  const order = shift([u / 2, u, u * 2], roll(0, 2))
  return job(
    '调好制图用的尺',
    `${rows.map((h, i) => docks[i] + h * u + '人').join('、')}。要让最高的条正好占 5 格。换好每格人数，再算${docks[middle]}占几格。`,
    ['先找到最多的人数，再把它平均分到 5 格里。', '最高的条对准数尺第 5 格。用同一把尺读另一个站。'],
    `最多是 ${5 * u} 人，每格表示 ${5 * u}÷5＝${u} 人。${docks[middle]}的 ${target * u} 人占 ${target} 格。`,
    (host) => {
      const ruler = add(host, 'ruler')
      const options = add(host, 'scales')
      let chosen = 0
      function show() {
        ruler.innerHTML = Array.from(
          { length: 7 },
          (_, i) => `<span>${chosen || i === 0 ? chosen * i : '?'}</span>`,
        ).join('')
      }
      show()
      const buttons = order.map((v) => button(options, '每格' + v + '人', v + ' 人/格'))
      buttons.forEach((b, i) => {
        b.setAttribute('aria-pressed', 'false')
        b.onclick = () => {
          chosen = order[i]
          buttons.forEach((btn, j) => btn.setAttribute('aria-pressed', String(i === j)))
          show()
        }
      })
      const h = numberField(host, docks[middle], '格')
      return () =>
        chosen !== u
          ? '选一把尺，让第 5 格和人数最多的站对上。'
          : h() === target || '刻度合适。再把这站的人数除以每格的人数。'
    },
  )
}

function drawBars(stage: number, roll: Roll): Job {
  const unit = roll(1, 4) * 2
  const low = roll(1, 2),
    offset = roll(0, 2)
  const whole = shift([2, 4, 5], offset)
  const small = (low + 0.5) * unit
  const counts =
    stage === 0
      ? whole.map((h) => h * unit)
      : stage === 1
        ? shift([1.5, 3, 4.5], offset).map((h) => h * unit)
        : [small + unit, small, small * 2]
  const actual = counts.map((n, i) => [stage === 0 || stage === 2 ? 0 : n + (i === offset ? unit / 2 : 0)])
  const answer = counts
    .map((n, i) => docks[i] + ((n / unit) % 1 === 0 ? n / unit + ' 格' : Math.floor(n / unit) + ' 格半'))
    .join('，')
  const data = counts.map((n, i) => docks[i] + n + '人').join('、')
  const instruction = [
    `${data}。每格 ${unit} 人。点每列的目标高度画图，也可以用加减号调一整格。`,
    `${data}。图里有一根条多画了半格。找出它，点图或按减号修好。每格 ${unit} 人。`,
    `直沽 ${counts[0]} 人，棉三比直沽少 ${unit} 人，金茂是棉三的 2 倍。每格 ${unit} 人。画出三站人数，加减号每次调半格。`,
  ]
  return job(
    ['画出三站人流', '找回多出的半格', '按线索补图'][stage],
    instruction[stage],
    [
      stage === 2 ? '先算棉三，再根据棉三的人数算金茂。' : '先看每格表示多少人，再把人数换成格数。',
      stage === 0
        ? '每站的人数除以每格人数，就是要画的格数。'
        : `每半格代表 ${unit / 2} 人。先数整格，再看是否需要半格。`,
    ],
    (stage === 2 ? `棉三 ${small} 人，金茂 ${small * 2} 人。` : '') + `每格 ${unit} 人，${answer}。`,
    (host) => {
      const chart = graph(host, unit, actual, { draw: true, half: stage !== 0 })
      return () => {
        const read = chart.read(),
          i = read.findIndex((n, j) => n !== counts[j])
        if (i < 0) return true
        return `${docks[i]}这一根${read[i] > counts[i] ? '高了' : '还不够高'}。看看它现在表示 ${read[i]} 人。`
      }
    },
  )
}

function compare(stage: number, roll: Roll): Job {
  const unit = roll(2, 5) * 2,
    offset = roll(0, 2)
  if (stage === 0) {
    const values = shift([2, 3, 5], offset).map((h) => h * unit)
    const skip = roll(0, 2),
      target = 10 * unit - values[skip]
    const fit = values.map((n, i) => ({ n, name: docks[i] })).filter((_, i) => i !== skip)
    return job(
      '正好坐满一条船',
      `游船有 ${target} 个座位，只停两个站。点选两个站，让这两站的候船人全部上船，刚好坐满。`,
      ['先读一个站的人数，看看上船后还剩多少座位。', '再找一个人数正好等于剩余座位数的站。'],
      `${fit[0].name}有 ${fit[0].n} 人，${fit[1].name}有 ${fit[1].n} 人，合起来是 ${target} 人。`,
      (host) => {
        const chart = graph(
          host,
          unit,
          values.map((n) => [n]),
          { select: 2 },
        )
        return () => {
          const [a, b] = chart.picks()
          if (b === undefined) return '请点两根直条，或点下方的两个站名。'
          const sum = values[a] + values[b]
          return (
            sum === target ||
            (sum > target ? '这两个站的总人数比座位多。试着换掉一个站。' : '还会有空座。看看哪个站可以多坐几人。')
          )
        }
      },
    )
  }
  if (stage === 1) {
    const a = 5 * unit,
      b = 2 * unit,
      move = (a - b) / 2
    return job(
      '雨伞不用全搬走',
      `直沽有 ${a} 把伞，棉三有 ${b} 把。小津想把相差的 ${a - b} 把都搬过去。试着从直沽往棉三移伞，让两边一样多。`,
      ['从左边移一把给右边，左边少一把，右边多一把。', '移一把，相差的数量减少两把。想想原来的差应该分成几份。'],
      `两边相差 ${a - b} 把。每移一把，相差就少两把，所以移 ${move} 把，两边各有 ${a - move} 把。`,
      (host) => {
        const chart = graph(host, unit, [[a], [b]], { names: docks.slice(0, 2), topic: '码头雨伞（把）' })
        const row = add(host, 'stepper'),
          left = button(row, '送回直沽一把', '← 送回')
        const status = add(row, 'moved')
        const right = button(row, '移到棉三一把', '移伞 →')
        let n = 0
        function update() {
          left.disabled = n === 0
          right.disabled = n === a - b
          status.textContent = `已移 ${n} 把`
          chart.set([a - n, b + n])
        }
        status.setAttribute('aria-live', 'polite')
        left.onclick = () => {
          n--
          update()
        }
        right.onclick = () => {
          n++
          update()
        }
        update()
        return () =>
          n === move || (n > move ? '棉三的伞反而更多了，往回送几把。' : '直沽的伞更多，还可以继续往棉三移。')
      },
    )
  }
  const amounts = shift([2.5, 3.5, 5], offset).map((h) => h * unit)
  const top = amounts.indexOf(5 * unit),
    pair = docks.filter((_, i) => i !== top)
  return job(
    '两个小站合起来',
    `${pair.join('和')}的候船人数合起来，比${docks[top]}多多少人？先点出要相加的两根条，再填人数差。`,
    ['先找出句子中“合起来”指的是哪两站。', `一个小站的条顶在两条刻度线中间，半格是 ${unit / 2} 人。`],
    `两站共 ${2.5 * unit}＋${3.5 * unit}＝${6 * unit} 人。减去 ${5 * unit} 人，多 ${unit} 人。`,
    (host) => {
      const chart = graph(
        host,
        unit,
        amounts.map((n) => [n]),
        { select: 2 },
      )
      const diff = numberField(host, '合起来多', '人')
      return () =>
        chart.picks().length !== 2 || chart.picks().includes(top)
          ? '把要合起来的两个小站点亮。'
          : diff() === unit || '先相加，再把用来比较的那一站人数减去。'
    },
  )
}

function doubleBars(stage: number, roll: Roll): Job {
  const u = roll(2, 5),
    reverse = roll(0, 1) === 1,
    offset = roll(0, 2)
  // Keep each pair attached to its legend, even when the display order is swapped.
  const show = (pairs: number[][]) => pairs.map((pair) => (reverse ? [...pair].reverse() : pair).map((n) => n * u))
  const legend: [string, string] = reverse ? ['下午', '上午'] : ['上午', '下午']
  if (stage === 0) {
    const rows = shift(
      [
        [2, 5],
        [4, 3],
        [1, 4],
      ],
      offset,
    )
    const answer = rows.findIndex(([, pm]) => pm === 5)
    return job(
      '按下午客流派船',
      '先看图例，点出下午人数最多的站。这个站下午比上午多了多少人？',
      ['图例里哪种条代表下午？先只看这种条。', '选好站后，在同一站内比较下午和上午两根条的高度。'],
      `${docks[answer]}下午有 ${5 * u} 人，上午有 ${2 * u} 人，下午多 ${3 * u} 人。`,
      (host) => {
        const chart = graph(host, u, show(rows), { legend, select: 1 }),
          diff = numberField(host, '多了', '人')
        return () =>
          chart.picks()[0] !== answer
            ? '对照图例，只在下午的三根条里找最高的。'
            : diff() === 3 * u || '站选对了。请比较这个站自己的两根条。'
      },
    )
  }
  if (stage === 1) {
    const a = u * 4,
      b = u * 3
    return job(
      '人数多，达标率就高吗',
      '图中只有体育测试达标人数。甲班达标人数更多，达标率就一定更高吗？再填一个例子，让甲班一半达标、乙班全部达标。',
      [
        '先把同一班的男生和女生达标人数相加。图中有没有全班参测人数？',
        '一半达标，参测人数就是达标人数的 2 倍。全部达标，两个人数一样。',
      ],
      `甲班 ${a} 人达标、${a * 2} 人参测，只达标一半。乙班 ${b} 人达标、${b} 人参测，全部达标。只看达标人数，无法比较达标率。`,
      (host) => {
        graph(
          host,
          u,
          show([
            [3, 1],
            [1, 2],
          ]),
          { legend: reverse ? ['女生', '男生'] : ['男生', '女生'], names: ['甲班', '乙班'], topic: '达标人数（人）' },
        )
        const pick = choices(host, ['一定更高', '不一定更高'])
        const ta = numberField(host, '甲班参测', '人'),
          tb = numberField(host, '乙班参测', '人')
        return () =>
          pick() !== 1
            ? '参加测试的人数可能不同。先试想一个班只达标一半。'
            : ta() !== a * 2
              ? '甲班一半达标，参测总人数要是达标人数的两倍。'
              : tb() === b || '乙班全部达标，参测人数和达标人数一样多。'
      },
    )
  }
  const data = shift(
    [
      [2, 6],
      [5, 4],
      [3, 3],
    ],
    offset,
  )
  const answer = data.findIndex(([a, b]) => a + b === 9)
  return job(
    '全天最忙的站',
    '哪站上下午两次人数合计最多？点出这个站，再算它比合计排第二的站多几人。',
    ['不能只看最高的一根条，每站都要把两次人数相加。', '把三站的总数从大到小排一排，用最大的减去第二大的。'],
    `${data.map(([a, b], i) => docks[i] + (a + b) * u + ' 人').join('，')}。${docks[answer]}最多，比第二名多 ${u} 人。`,
    (host) => {
      const chart = graph(host, u, show(data), { legend, select: 1 })
      const diff = numberField(host, '比第二名多', '人')
      return () =>
        chart.picks()[0] !== answer
          ? '看同一站的两根直条加起来有多高。'
          : diff() === u || '第一名找对了。要与第二名的总人数比较。'
    },
  )
}

export const port: Maker = (group, stage, seed) => {
  if (!Number.isInteger(group) || group < 0 || group >= portGroups.length || ![0, 1, 2].includes(stage))
    throw new RangeError('Invalid port task')
  // Consecutive review seeds shift the first RNG draw by 0.382 of its range.
  // This changes the vertical scale even with just four possible step sizes.
  return [readScale, drawBars, compare, doubleBars][group](
    stage,
    rng(2654435761 + Math.imul(seed - 1, 985) + group * 1697 + stage * 337),
  )
}
