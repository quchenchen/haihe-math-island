import { numberField } from '../jobs/types.ts'
import type { Maker } from './types.ts'

type Check = () => true | string

function box(host: HTMLElement, style: string, html = '') {
  const node = document.createElement('div')
  node.className = 'ds-' + style
  node.innerHTML = html
  host.append(node)
  return node
}

function button(host: HTMLElement, label: string, run: () => void) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.onclick = run
  host.append(b)
  return b
}

function pick(host: HTMLElement, labels: string[], onPick?: (i: number) => void, initial = -1) {
  const row = box(host, 'pick')
  let active = initial
  const buttons = labels.map((label, i) =>
    button(row, label, () => {
      active = i
      paint()
      onPick?.(i)
    }),
  )
  function paint() {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)))
  }
  paint()
  return () => active
}

function field(
  host: HTMLElement,
  label: string,
  unit: string,
  expected: number,
  error: string | ((x: number) => string),
): Check {
  const read = numberField(host, label, unit)
  return () => {
    const value = read()
    if (!Number.isFinite(value)) return `请把“${label}”填成整数。`
    return value === expected || (typeof error === 'string' ? error : error(value))
  }
}

function check(...checks: Check[]): Check {
  return () => {
    for (const test of checks) {
      const result = test()
      if (result !== true) return result
    }
    return true
  }
}

// Choose which way to work. Keep the pencil marks on both sides when a child flips the card.
function twoWays(host: HTMLElement, labels: string[], paths: ((side: HTMLElement) => Check)[]): Check {
  const panels: HTMLElement[] = []
  const current = pick(host, labels, (i) => panels.forEach((p, j) => (p.hidden = i !== j)), 0)
  const solve = paths.map((build, index) => {
    const side = box(host, 'side')
    panels.push(side)
    side.hidden = index !== 0
    return build(side)
  })
  return () => solve[current()]()
}

// First tap selects a destination. The next tap assigns the corresponding item.
// Swapping both selections is allowed, so a wrong first guess never traps the player.
function assign(host: HTMLElement, pairs: string[], items: string[], style: string) {
  const slots = box(host, 'slots')
  const rack = box(host, style)
  const targets = [-1, -1]
  let current = 0
  const destinations = pairs.map((_, i) =>
    button(slots, '', () => {
      current = i
      paint()
    }),
  )
  const buttons = items.map((item, i) => {
    const b = button(rack, '', () => {
      const other = 1 - current
      if (targets[other] === i) targets[other] = targets[current]
      targets[current] = i
      current = other
      paint()
    })
    b.innerHTML = item
    return b
  })
  function paint() {
    destinations.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(current === i))
      b.innerHTML =
        '<b>' +
        pairs[i] +
        '</b><span>' +
        (targets[i] < 0 ? '点选下方内容' : buttons[targets[i]].textContent) +
        '</span>'
    })
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(targets.includes(i)))
      b.dataset.slot = String(targets.indexOf(i) + 1)
    })
  }
  paint()
  return targets
}

const questions: Maker = (v) => {
  const [minutes, distance, other] = [
    [7, 420, 25],
    [8, 576, 15],
    [10, 900, 6],
  ][v]
  const action = ['奇奇走路', '小车行驶', '小船航行'][v]
  const verb = ['走', '行驶', '航行'][v]
  const speed = distance / minutes
  const base = distance + '÷' + minutes
  const formulas = [base, base + '×' + other]
  const prompts = [
    `平均每分钟${verb}多少米？`,
    `照此速度，${other} 分钟能${verb}多少米？`,
    `${verb}完 ${other} 米需要几分钟？`,
    `照此速度，再${verb} ${other} 分钟，共${verb}了多少米？`,
  ]
  const order = [
    [2, 1, 3, 0],
    [0, 3, 2, 1],
    [1, 0, 3, 2],
  ][v]
  return {
    title: '给算式投递问题',
    prompt: `${action}，${minutes} 分钟${verb}了 ${distance} 米。给两个算式分别配上能解答的问题。`,
    strategy: '倒着读算式，找最后一步的单位',
    hints: [
      `把这段路平均分成 ${minutes} 格，每格对应 1 分钟。想一想第一道除法求的是哪一格。`,
      `第二道把每分钟的路程取了 ${other} 份。算式里有没有再加上已经${verb}过的路程？`,
    ],
    steps: [
      `${distance} 米平均分成 ${minutes} 份，${base}＝${speed}（米/分）。第一个问题是“${prompts[0]}”`,
      `每分钟${verb} ${speed} 米，${other} 分钟就有 ${other} 份。第二个问题是“${prompts[1]}”`,
    ],
    why: '第一张问速度，第二张问一段时间内的路程。若问一共走了多少路，还要把前后两段相加。',
    alternate: `把得数放回问题里。${speed}×${minutes}＝${distance} 米，${speed}×${other}＝${speed * other} 米。若问用了几分钟，最后要用路程除以速度。`,
    mount(host) {
      const root = box(host, 'game')
      const road = box(
        root,
        'strip',
        `<span>${distance} 米 · 每格 1 分钟</span><div>${'<i></i>'.repeat(minutes)}</div>`,
      )
      road.setAttribute('aria-label', minutes + ' 等份的路程')
      box(root, 'cue', '先配第一张，再配第二张。点算式可以改投。')
      const active = assign(
        root,
        formulas,
        order.map((i) => prompts[i]),
        'letters',
      )
      return () => {
        if (active.includes(-1)) return '两张算式卡都要收到自己的问题。'
        if (order[active[0]] !== 0) return `第一道只除了一次。米除以分钟，得到的是每分钟能${verb}的米数。`
        if (order[active[1]] === 3) return `“再……共……”要加上最初的 ${distance} 米。第二个算式没有这一步。`
        return order[active[1]] === 1 || `最后乘的是时间，所以求的是路程。看看问题中“${other}”的单位。`
      }
    },
  }
}

const books: Maker = (v) => {
  const [before, now, count] = [
    [150, 125, 4],
    [238, 189, 5],
    [198, 162, 7],
  ][v]
  const saved = before - now
  const total = count * saved
  return {
    title: '书屋的双面价签',
    prompt: `三味书屋的《神奇校车》原价每套 ${before} 元，现价 ${now} 元。奇奇买了 ${count} 套，一共省了多少元？`,
    strategy: '先求一套的差，再把它放大',
    hints: ['一张价签上，哪两笔钱的差才是省下的钱？', '每一套省下的钱都一样。先做一道减法，再数有几份。'],
    steps: [
      `一套少付 ${before}－${now}＝${saved}（元）。`,
      `${count} 套一共省 ${saved}×${count}＝${total}（元）。先算差，乘的数更小。`,
    ],
    alternate: `两张购物小票相减也行。原来要付 ${before}×${count}＝${before * count} 元，现在付 ${now}×${count}＝${now * count} 元，两笔相差 ${total} 元。`,
    why: `选哪种算法都一样，每套少付的 ${saved} 元一共有 ${count} 份。`,
    mount(host) {
      const root = box(host, 'game')
      box(root, 'shelf', '<i></i>'.repeat(count)).setAttribute('aria-label', count + ' 套书')
      box(root, 'cue', '选一条结账路线，做完一条就能交卷。')
      const path = twoWays(
        root,
        ['先算每套', '比较两张小票'],
        [
          (side) => {
            box(side, 'ticket', `<span>原价 <b>${before}</b> 元</span><span>现价 <b>${now}</b> 元</span>`)
            return field(side, '每套省', '元', saved, '求便宜了多少，要用原价减现价。')
          },
          (side) =>
            check(
              field(side, count + ' 套原价', '元', before * count, `原来每套 ${before} 元，要买 ${count} 套。`),
              field(side, count + ' 套现价', '元', now * count, '这次付款用的是折后的单价。'),
            ),
        ],
      )
      return check(
        path,
        field(root, '一共省', '元', total, (x) =>
          x === now * count
            ? '这是实付款。再比较一下原价总额与实付款。'
            : `每套省的钱要计算 ${count} 次。也可以切到另一条路线核对。`,
        ),
      )
    },
  }
}

const mouse: Maker = (v) => {
  const [cash, count, ...prices] = [
    [6000, 42, 213, 154, 119],
    [5000, 36, 128, 146, 163],
    [4700, 32, 171, 143, 158],
  ][v]
  const best = prices.findIndex((p) => p * count <= cash)
  const price = prices[best],
    paid = price * count,
    rest = cash - paid
  const cap = Math.floor(cash / count)
  const labels = ['A', 'B', 'C']
  return {
    title: '机房采购员',
    prompt: `刘老师带了 ${cash} 元，要给学校买 ${count} 个同款鼠标。点选买得起的款式，填好收据。`,
    strategy: '按单价从低到高试算',
    hints: [
      '先选最便宜的一款，算一整批需要多少钱。预算是给所有鼠标的。',
      '再试第二便宜的。它如果超出预算，更贵的就不必再算了。余额＝带的钱－实付款。',
    ],
    steps: [
      `最便宜的是 ${labels[best]} 款。${price}×${count}＝${paid}（元），够买。`,
      `第二便宜的单价为 ${[...prices].sort((a, b) => a - b)[1]} 元，买一批要 ${[...prices].sort((a, b) => a - b)[1] * count} 元，超出预算。只有 ${labels[best]} 款可行。`,
      `买完还剩 ${cash}－${paid}＝${rest}（元）。`,
    ],
    alternate: `先算每个最多能花多少。${cash}÷${count}＝${cap} 余 ${cash % count}，单价最多 ${cap} 元。再看哪个价签没有超过它。`,
    why: `用付款加余额验算，${paid}＋${rest}＝${cash} 元，收据对上了。`,
    mount(host) {
      const root = box(host, 'game')
      const cards = box(root, 'mice')
      const receipt = box(root, 'cue', '点一款鼠标，把它装进采购箱。')
      let chosen = -1
      const list = prices.map((p, i) => {
        const b = button(cards, '', () => {
          chosen = i
          list.forEach((item, n) => item.setAttribute('aria-pressed', String(i === n)))
          receipt.textContent = `${labels[i]} 款　${p} 元 × ${count} 个`
        })
        b.innerHTML = `<svg viewBox="0 0 68 52" aria-hidden="true"><g transform="rotate(${(i - 1) * 20} 34 26)" stroke="#214d64" stroke-width="2.3" stroke-linejoin="round"><rect width="34" height="46" x="17" y="3" rx="16" fill="${['#ffd582', '#90e0cf', '#b4d5ff'][i]}"/><path d="M17 21H51M34 3V20"/><rect x="31" y="10" width="6" height="12" rx="3" fill="white"/></g></svg><b>${labels[i]} 款</b><span>${p} 元</span>`
        return b
      })
      return check(
        () =>
          chosen < 0
            ? '请先在上面挑一款鼠标。'
            : chosen === best || `这一款每个 ${prices[chosen]} 元，乘 ${count} 后比预算高。看看还有更便宜的吗？`,
        field(root, '实付款', '元', paid, '鼠标都选同一款。每个单价乘购买个数才是实付款。'),
        field(root, '还剩', '元', rest, `实付款加上找回的钱，应该正好是 ${cash} 元。`),
      )
    },
  }
}

const tea: Maker = (v) => {
  const [n, discount, payment] = [
    [8, 98, 566],
    [10, 115, 565],
    [6, 86, 688],
  ][v]
  const sum = payment + discount
  const price = sum / n
  return {
    title: '丝路茶礼的原价',
    prompt: `丝路交流会上，李老师给 ${n} 名外国友人每人买一小罐茶叶。整单优惠 ${discount} 元，最终付 ${payment} 元。每罐原价多少元？`,
    strategy: '倒放结账过程，再平均分',
    hints: [
      '店家先算总价，再减掉优惠，才得到实付款。现在要倒着走。',
      '优惠是整单的。把这笔钱还原后，再分给相同的茶罐。',
    ],
    steps: [
      `实付款比原来的总价少了 ${discount} 元。加回去，${payment}＋${discount}＝${sum}（元）。`,
      `${n} 人每人一罐，买了 ${n} 罐。每罐原价 ${sum}÷${n}＝${price}（元）。`,
    ],
    alternate: `从售货员的方向再走一遍。先收 ${price}×${n}＝${sum} 元，再减 ${discount} 元，实际收 ${payment} 元，和收据一致。`,
    why: `先把优惠还给整张订单，才能按罐平均分。每罐原价 ${price} 元。`,
    mount(host) {
      const root = box(host, 'game')
      box(root, 'tea', '<i></i>'.repeat(n)).setAttribute('aria-label', n + ' 罐茶叶')
      const ticket = box(root, 'ticket')
      const paint = (i: number) => {
        ticket.textContent = `${payment} 元　${['＋', '－', '？'][i]}　${discount} 元　＝　原价合计`
      }
      paint(2)
      const sign = pick(root, ['加回优惠', '再减优惠'], paint)
      return check(
        () =>
          sign() === 0 ||
          (sign() === 1 ? '付款时已经减过一次优惠了。要回到原价，倒着做哪一步？' : '先选择怎么把实付款变回原价。'),
        field(root, '原价合计', '元', sum, '整张收据补上优惠后，应该比实付款大。'),
        field(root, '每罐原价', '元', price, (x) =>
          x === sum ? '这是整单的原价。还要平均分给每一罐。' : `把每罐原价乘 ${n}，再减优惠，能得到实付款吗？`,
        ),
      )
    },
  }
}

const statues: Maker = (v) => {
  const [a, na, b, nb, budget] = [
    [385, 3, 226, 9, 3500],
    [218, 6, 375, 4, 2700],
    [324, 5, 230, 6, 3000],
  ][v]
  const total = a * na + b * nb
  const enough = total <= budget
  const highA = Math.ceil(a / 10) * 10,
    highB = Math.ceil(b / 10) * 10
  const lowA = Math.floor(a / 10) * 10,
    lowB = Math.floor(b / 10) * 10
  const verdict = total === budget ? '正好够用' : enough ? '够用' : '不够用'
  return {
    title: '敦煌彩塑装箱',
    prompt: `一位游客在敦煌买了 ${na} 个 A 款和 ${nb} 个 B 款彩塑纪念品。带 ${budget} 元够吗？`,
    strategy: '按款分箱，分别算钱再合并',
    hints: [
      '两种价格不能混着乘。先把每款的单价与它自己的个数配对。',
      '把两只箱子的价钱加起来，和带的钱比一比。刚好相等也能付清。',
    ],
    steps: [
      `A 箱有 ${na} 个，要付 ${a}×${na}＝${a * na}（元）。`,
      `B 箱有 ${nb} 个，要付 ${b}×${nb}＝${b * nb}（元）。`,
      `共需 ${a * na}＋${b * nb}＝${total}（元）。${budget}${enough ? (total === budget ? '＝' : '＞') : '＜'}${total}，${verdict}。`,
    ],
    alternate:
      total === budget
        ? `先付 A 箱。${budget}－${a * na}＝${b * nb}（元），刚好付 B 箱。往上或往下估都不能判断刚好够，必须精算。`
        : enough
          ? `都往上估。${highA}×${na}＋${highB}×${nb}＝${highA * na + highB * nb}（元）。连估多的数也没超过预算，一定够用。`
          : `都往下估。${lowA}×${na}＋${lowB}×${nb}＝${lowA * na + lowB * nb}（元）。连估少的数也超过预算，一定不够。`,
    why: `两箱共 ${total} 元。${
      total === budget
        ? '和预算相等，能买齐，余额为 0。'
        : enough
          ? '还剩 ' + (budget - total) + ' 元。'
          : '还差 ' + (total - budget) + ' 元。'
    }`,
    mount(host) {
      const root = box(host, 'game')
      const crates = box(root, 'crates')
      const receipts = [
        [a, na],
        [b, nb],
      ].map(([price, n], i) => {
        const name = (i ? 'B' : 'A') + ' 款'
        const tray = box(
          crates,
          'crate',
          `<b>${name} · ${price} 元/个</b><div>${'<i></i>'.repeat(n)}</div><span>装入 ${n} 个</span>`,
        )
        return field(
          tray,
          name + '合计',
          '元',
          price * n,
          `${name}的单价是 ${price} 元，这箱里有 ${n} 个。看看有没有用错数量。`,
        )
      })
      box(root, 'cue', '换一副估价眼镜，先看看价格的大致范围。')
      const lens = box(root, 'ticket')
      const paint = (i: number) => {
        const [pa, pb] = [
          [lowA, lowB],
          [a, b],
          [highA, highB],
        ][i]
        const relation = ['至少', '等于', '至多'][i]
        lens.textContent = `实际总价 ${relation} ${pa} × ${na} ＋ ${pb} × ${nb}`
      }
      pick(root, ['往下估', '看原价', '往上估'], paint, 1)
      paint(1)
      const sum = field(root, '两箱共需', '元', total, '请把按原价算出的两箱总金额相加。')
      const decide = pick(root, ['够用', '不够用'])
      return check(
        ...receipts,
        sum,
        () =>
          decide() === (enough ? 0 : 1) ||
          (decide() < 0 ? '钱带够了吗？请给游客一个答复。' : '总价小于或等于带的钱，都可以付清。'),
      )
    },
  }
}

const drive: Maker = (v) => {
  const [distance, hours, used, covered] = [
    [375, 6, 3, 225],
    [452, 7, 3, 200],
    [595, 8, 5, 355],
  ][v]
  const left = distance - covered,
    time = hours - used,
    speed = left / time
  return {
    title: '开往西安的里程牌',
    prompt: `奇奇一家从洛阳自驾去西安，全程约 ${distance} 千米，计划用时 ${hours} 小时。已经行驶 ${used} 小时，走了 ${covered} 千米。要按时到达，剩下的路平均每小时要走多少千米？`,
    strategy: '路程和时间都取剩下的部分',
    hints: [
      '把两条进度条上的已用部分都遮住。距离要减已走的路，时间要减已经用掉的小时数。',
      '把还要走的千米数平均分到剩下的几小时里，两种量必须是同一段的。',
    ],
    steps: [
      `还可以开 ${hours}－${used}＝${time}（小时）。`,
      `还要走 ${distance}－${covered}＝${left}（千米）。`,
      `剩下这段路的平均速度是 ${left}÷${time}＝${speed}（千米/时）。`,
    ],
    alternate: `反过来试开。每小时 ${speed} 千米，接下来 ${time} 小时走 ${speed * time} 千米，再加已走的 ${covered} 千米，正好是全程 ${distance} 千米。`,
    why: '过去走得快慢不用猜。只要把剩下的路和剩下的时间配成一对，就能定下接下来每小时的目标。',
    mount(host) {
      const root = box(host, 'game')
      const route = box(root, 'route', '<div><b>洛阳</b><span>●　当前位置</span><b>西安</b></div>')
      for (const [total, done, unit] of [
        [distance, covered, '千米'],
        [hours, used, '小时'],
      ] as const) {
        const row = box(route, 'road', `<span>${unit === '千米' ? '已走' : '已用'} ${done}</span><span>剩下 ?</span>`)
        row.style.gridTemplateColumns = done + 'fr ' + (total - done) + 'fr'
        box(route, 'road-label', `共 ${total} ${unit}`)
      }
      const focus = box(root, 'cue', '点下面的按钮，选出接下来要研究的两段。')
      const portion = pick(root, ['已走的部分', '剩下的部分', '全程'], (i) => {
        route.dataset.focus = String(i)
        focus.textContent = ['现在看的是前面那段。', '现在看的是从当前位置到西安。', '现在看的是洛阳到西安全程。'][i]
      })
      return check(
        () => portion() === 1 || '上面两条，哪一段表示还没走的路和还可以用的时间？',
        field(root, '还要走', '千米', left, `全程里要扣掉已经走过的 ${covered} 千米。`),
        field(root, '还可以开', '小时', time, '把已经开过的时间从原计划中减掉。'),
        field(root, '每小时走', '千米', speed, (x) =>
          x === covered / used
            ? '这是已经走过那一段的速度，要改用后面一段的数据。'
            : '把后面一段路平均分给剩下的每一小时，别用全程时间。',
        ),
      )
    },
  }
}

const scarves: Maker = (v) => {
  const [scale, ...lengths] = [
    [5, 7, 3, 6, 2],
    [10, 2, 6, 4, 8],
    [4, 6, 2, 7, 4],
  ][v]
  const names = ['素面', '提花', '刺绣', '印花']
  const high = lengths.indexOf(Math.max(...lengths))
  const low = lengths.indexOf(Math.min(...lengths))
  const diff = lengths[high] - lengths[low]
  return {
    title: '找出工坊的两匹彩绸',
    prompt: '下面是丝绸工坊制作的四种围巾数量图。横轴每格代表几条？依次点出数量最多和最少的款式，再算它们相差几条。',
    strategy: '先读刻度，再比较条形的末端',
    hints: [
      '横轴从 0 开始。两个相邻数字的差，就是一格代表的条数。',
      '最长的条形比最短的多伸出了几格？格数乘每格的条数，才是数量差。',
    ],
    steps: [
      `横轴从 0 到 ${scale * 8}，共 8 格。每格是 ${scale * 8}÷8＝${scale}（条）。`,
      `最长是${names[high]}款，有 ${lengths[high] * scale} 条。最短是${names[low]}款，有 ${lengths[low] * scale} 条。`,
      `相差 ${lengths[high] * scale}－${lengths[low] * scale}＝${diff * scale}（条）。`,
    ],
    alternate: `把最短的条形盖在最长的上面，还露出 ${lengths[high]}－${lengths[low]}＝${diff} 格。直接算 ${diff}×${scale}＝${diff * scale}（条）。`,
    why: `格数和条数的单位不同。每隔一格增加 ${scale} 条，差 ${diff} 格就差 ${diff * scale} 条。`,
    mount(host) {
      const root = box(host, 'game')
      const selected = assign(
        root,
        ['数量最多', '数量最少'],
        names.map((name, i) => '<span>' + name + '</span><i><b style="width:' + lengths[i] * 12.5 + '%"></b></i>'),
        'chart',
      )
      const chart = root.querySelector<HTMLElement>('.ds-chart')!
      chart
        .querySelectorAll('button')
        .forEach((b, i) => b.setAttribute('aria-label', `${names[i]}款，条形长 ${lengths[i]} 格`))
      box(
        chart,
        'axis',
        Array.from({ length: 9 }, (_, i) => '<span style="left:' + i * 12.5 + '%">' + i * scale + '</span>').join(''),
      )
      box(root, 'unit', '横轴　制作数量（条）')
      return check(
        field(root, '每格代表', '条', scale, '数一数 0 和最右边数字之间有几个间隔，再用总条数除以间隔数。'),
        () => selected[0] === high || '先点“数量最多”，再点从零出发延伸到最右边的一条。',
        () => selected[1] === low || '点“数量最少”，再点离零点最近的一条。',
        field(root, '相差', '条', diff * scale, (x) =>
          x === diff
            ? '你数出了相差的格数。每格代表几条？'
            : '从最多的条数里减掉最少的条数，或数多出来的格数再乘刻度。',
        ),
      )
    },
  }
}

const deals: Maker = (v) => {
  const [count, price, group, cut, per] = [
    [90, 80, 800, 40, 5],
    [65, 80, 800, 60, 5],
    [45, 80, 800, 45, 4],
  ][v]
  const total = count * price,
    coupons = Math.floor(total / group),
    saved = coupons * cut,
    byPiece = count * per
  const a = total - saved,
    b = total - byPiece
  const winner = a < b ? 0 : a > b ? 1 : 2
  const conclusion = ['方案一更省钱', '方案二更省钱', '两种一样省钱'][winner]
  const rem = total % group
  return {
    title: '围巾订单选优惠',
    prompt: `一家外企订购 ${count} 条不同款式的丝绸围巾，每条原价 ${price} 元。两种优惠只能选一种。给订单盖满减章，再比较两张收据。`,
    strategy: '满减只算整组，逐件优惠按条算',
    hints: [
      `先算出不优惠时的总价。每凑够 ${group} 元才有一枚章，不能把剩下的零钱也算一组。`,
      '第一种用章数乘每章减的钱，第二种用条数乘每条减的钱。你填的是优惠后实际要付的钱。',
    ],
    steps: [
      `原价是 ${price}×${count}＝${total}（元）。`,
      `方案一可盖 ${coupons} 枚章，${group}×${coupons}＝${group * coupons}（元）${rem ? '，余下 ' + rem + ' 元不够再盖一枚' : '，刚好分完'}。实付 ${total}－${cut}×${coupons}＝${a}（元）。`,
      `方案二每条少付 ${per} 元，实付 ${total}－${per}×${count}＝${b}（元）。`,
      `比较两张收据，${conclusion}。`,
    ],
    alternate: `原价一样，直接比省下的钱。第一种减 ${coupons}×${cut}＝${saved} 元，第二种减 ${count}×${per}＝${byPiece} 元。${winner === 2 ? '两边相等。' : '谁减得多，谁就少付。'}`,
    why: conclusion + '。' + (winner === 2 ? `实付都是 ${a} 元。` : `两种付法相差 ${Math.abs(a - b)} 元。`),
    mount(host) {
      const root = box(host, 'game')
      const ticket = box(root, 'coupons')
      ticket.innerHTML = `<div><span>方案一</span><b>每满 ${group} 元</b><b>减 ${cut} 元</b></div><div><span>方案二</span><b>每条围巾</b><b>减 ${per} 元</b></div>`
      box(root, 'cue', `给方案一盖章，每满 ${group} 元盖一枚。`)
      const pad = box(root, 'stamps')
      let n = 0
      const digits = box(pad, 'stamp-count')
      const minus = button(pad, '−1', () => update(n - 1))
      const plus = button(pad, '＋1', () => update(n + 1))
      const bundle = button(pad, '＋5', () => update(n + 5))
      const stamps = box(root, 'ink')
      function update(value: number) {
        n = value
        digits.textContent = n + ' 枚章'
        minus.disabled = n <= 0
        plus.disabled = n >= 15
        bundle.disabled = n > 10
        stamps.innerHTML = '<i></i>'.repeat(n)
      }
      update(0)
      const one = field(root, '方案一实付', '元', a, (x) =>
        x === saved ? '这是省下的钱，还要从总价中减去它。' : '从原价总额中减去全部印章抵掉的钱。',
      )
      const two = field(root, '方案二实付', '元', b, '可以先算每条优惠后的单价，再乘购买条数。')
      const choice = pick(root, ['选方案一', '选方案二', '一样省钱'])
      return check(
        () =>
          n === coupons ||
          (n < coupons ? `还有满 ${group} 元的一组没盖章。` : `章数太多。把章数乘 ${group} 元，不能超过原价总额。`),
        one,
        two,
        () =>
          choice() === winner ||
          (choice() < 0 ? '请给买家选一个结账方案。' : '付得少才更省钱。如果两笔钱相等，两种方案就一样。'),
      )
    },
  }
}

// Put the two walks on one clock. The gap can be measured either at showtime
// (extend the fast walk) or at the actual arrival (the slow walk is still short).
const movie: Maker = (v) => {
  const [slow, first, late, boost, early] = [
    [30, 2, 2, 5, 4],
    [36, 3, 3, 6, 2],
    [40, 4, 1, 8, 4],
  ][v]
  const fast = slow + boost,
    gap = early + late
  const atArrival = slow * gap
  const atShow = slow * late + fast * early
  const slowTime = atShow / boost + late + first
  const distance = slowTime * slow
  const fastTime = atArrival / boost
  return {
    title: '赶上电影开场',
    prompt: `奇奇从家去电影院，先以每分钟 ${slow} 米的速度走了 ${first} 分钟。按原速会迟到 ${late} 分钟。他从此处起每分钟多走 ${boost} 米，结果提前 ${early} 分钟到达。家离电影院多少米？`,
    strategy: '把两种走法放在同一时刻比较',
    hints: [
      '从提速处想象两名奇奇同时出发。一个早到，一个迟到，两次到达相隔的是提前和迟到的时间之和。',
      `在同一时刻停表。开映时，一个还差原速走 ${late} 分钟的路，另一个若不停步就会多走 ${early} 分钟。两人相距的米数除以每分钟多走的米数，得到提速后经过的时间。`,
    ],
    steps: [
      `新速度是 ${slow}＋${boost}＝${fast}（米/分）。两次到达相隔 ${early}＋${late}＝${gap}（分）。`,
      `想象两人都一直走到开映。慢的还差 ${slow}×${late}＝${slow * late} 米，快的会多走 ${fast}×${early}＝${fast * early} 米，两人相差 ${atShow} 米。`,
      `每分钟拉开 ${boost} 米。从提速到开映经过 ${atShow}÷${boost}＝${atShow / boost} 分钟。这段时间不含开头的 ${first} 分钟。`,
      `若全程按原速走，需 ${first}＋${atShow / boost}＋${late}＝${slowTime} 分钟。全程 ${slow}×${slowTime}＝${distance}（米）。`,
    ],
    alternate: `在快的刚到时停表更省步骤。慢的还差 ${gap} 分钟的路，即 ${slow}×${gap}＝${atArrival} 米。提速后走了 ${atArrival}÷${boost}＝${fastTime} 分钟。全程 ${slow}×${first}＋${fast}×${fastTime}＝${distance}（米）。`,
    why: `验算时间差。原速走 ${slowTime} 分钟，实际走 ${first + fastTime} 分钟，正好相差 ${gap} 分钟，和提前、迟到的总和相符。`,
    mount(host) {
      const root = box(host, 'game')
      const lines = box(root, 'timeline')
      // Compress the common start of both walks, but keep the two intervals around
      // showtime proportional to the actual number of minutes in each problem.
      lines.style.setProperty('--ds-show', (100 * (3 + early)) / (4 + gap) + '%')
      lines.style.setProperty('--ds-first', 300 / (4 + gap) + '%')
      lines.style.setProperty('--ds-last', (100 * (3 + gap)) / (4 + gap) + '%')
      lines.innerHTML = `<div><b>提速点</b><span><b>开映</b></span><b>到达</b></div>
        <div><span>提速走</span><i></i><em>早 ${early} 分</em></div>
        <div><span>原速走</span><i></i><em>晚 ${late} 分</em></div>`
      const delta = field(root, '到达相隔', '分钟', gap, '早到和迟到在开映的两侧。你可以把两段时间接到一起。')
      box(root, 'cue', '选一个时刻停表，两种方法任选一种。')
      const part = twoWays(
        root,
        ['开映时', '快的刚到时'],
        [
          (side) => {
            box(side, 'race', `<span>慢的还差 ${late} 分钟</span><b>影院</b><span>快的继续走<br>${early} 分钟</span>`)
            return check(
              field(
                side,
                '相距',
                '米',
                atShow,
                `慢的每分钟走 ${slow} 米，快的每分钟走 ${fast} 米。一段还没走，一段超过了影院，两段要相加。`,
              ),
              field(side, '提速到开映', '分钟', atShow / boost, `把两人相差的米数，除以每分钟多走的 ${boost} 米。`),
            )
          },
          (side) => {
            box(side, 'race ds-early', '<span>慢的还差一段路</span><b>影院</b><span>快的刚到</span>')
            return check(
              field(side, '相距', '米', atArrival, '快的刚到，慢的还没到。用原速乘两次到达相隔的分钟数。'),
              field(
                side,
                '提速后走了',
                '分钟',
                fastTime,
                `每过 1 分钟，快的就多走 ${boost} 米。相差的米数里有几个 ${boost}？`,
              ),
            )
          },
        ],
      )
      return check(
        delta,
        part,
        field(root, '家到影院', '米', distance, (x) => {
          if (x === distance - first * slow) return `你算出了提速后的路程，还要加上从家出发后先走的 ${first} 分钟。`
          return '开映时比较，就还原全程按原速走的时间。早到时比较，就把最初一段和提速后一段分别算出再相加。'
        }),
      )
    },
  }
}

export const story: Record<string, Maker> = {
  f4: questions,
  f5: books,
  f7: mouse,
  w1: tea,
  w2: statues,
  w3: drive,
  w4a: scarves,
  w4b: deals,
  extra: movie,
}
