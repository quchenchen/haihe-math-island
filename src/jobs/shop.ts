import { choices, numberField, rng, type Job, type Maker } from './types.ts'

export const shopGroups = ['早餐配对', '看懂单价', '骑行送餐', '整批备货', '预算与提问']

// All diagrams in the stall are inline so that they also work in the single-file build.
const icons = [
  '<path fill="#eb973c" d="M4 27 12 7 42 11 35 32Z"/><path fill="#ffc25b" d="M4 26 12 7 26 20 42 11 35 28Z"/><path fill="#64a14e" d="m23 16 5-9 4 5 11-4-3 7-12 5Z"/><path stroke="#ab5720" d="M11 24 24 20 36 26M15 11l7 5"/><path fill="#fff0af" d="m15 19 3-2 2 2-2 2Z"/>',
  '<path fill="#e8a455" d="M3 20h42l-5 12H8Z"/><path fill="#fff7cf" d="M5 20q0-9 7-11l2-4 5 3q6 2 6 12Zm18 0q1-8 7-10l3-5 4 4q6 1 7 11Z"/><path fill="none" stroke="#c58240" d="m10 13 5-5 5 5m9 0 4-5 5 5M6 25h36"/>',
  '<path fill="#71d0c6" d="M10 9h28l-4.5 24h-19Z"/><path stroke="#457687" d="M25 13 28 3h8"/><path fill="#fff3cd" d="M8 9h32v5H8zm7 9h18l-1.5 10h-15Z"/><path fill="#ed9554" d="m21 22 3-3 3 3-3 4Z"/>',
  '<path fill="#e9b269" d="M4 15h40l-8 16H12Z"/><ellipse cx="24" cy="15" rx="20" ry="7" fill="#fff4d1"/><ellipse cx="24" cy="15" rx="16" ry="4" fill="#c3733d"/><path fill="#72b83d" d="m14 13 6-1v4h-6Zm12 2 6-3 1 3-7 3Z"/><path stroke="#fff7c0" d="M10 24h28"/>',
]
const icon = (index: number) =>
  `<svg class="life-food" viewBox="0 0 48 37" aria-hidden="true" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[index]}</svg>`

function panel(host: HTMLElement, cls: string, html = '') {
  const el = document.createElement('div')
  el.className = 'life-' + cls
  el.innerHTML = html
  host.append(el)
  return el
}
function receipt(host: HTMLElement, title: string, lines: string[]) {
  return panel(host, 'receipt', `<strong>${title}</strong>${lines.map((x) => `<span>${x}</span>`).join('')}`)
}
// A press takes one item from the shelf. Press again to return it. Selecting a new
// item from the same shelf swaps the order without forcing the child to start over.
function shelf(host: HTMLElement, labels: string[], mode: 'meal' | 'one' | 'pair') {
  const box = panel(host, 'shelf')
  if (mode === 'one') box.classList.add('life-tickets')
  const selected: number[] = []
  const status = panel(host, 'basket')
  status.setAttribute('aria-live', 'polite')
  const draw = () => {
    Array.from(box.children).forEach((el, i) => el.setAttribute('aria-pressed', String(selected.includes(i))))
    const values = selected.map((i) => labels[i].split('<')[0])
    status.textContent = values.length
      ? '已选　' + values.join(' ＋ ')
      : mode === 'meal'
        ? '各选一种主食和饮品'
        : mode === 'pair'
          ? '选两样，点一下可以放回'
          : '点一张小票'
  }
  labels.forEach((label, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.innerHTML = (mode === 'one' ? '' : icon(i)) + `<span>${label}</span>`
    b.onclick = () => {
      const was = selected.indexOf(i)
      if (was >= 0) selected.splice(was, 1)
      else {
        if (mode === 'meal') {
          const same = selected.findIndex((j) => Math.floor(j / 2) === Math.floor(i / 2))
          if (same !== -1) selected.splice(same, 1)
        } else if (selected.length === (mode === 'one' ? 1 : 2)) selected.shift()
        selected.push(i)
      }
      draw()
    }
    box.append(b)
  })
  draw()
  return () => [...selected]
}

function stepper(host: HTMLElement, label: string, max: number, render: (n: number) => void) {
  const box = panel(host, 'stepper')
  let n = 0
  const minus = document.createElement('button'),
    plus = document.createElement('button'),
    value = document.createElement('output')
  box.append(minus, value, plus)
  const draw = () => {
    value.textContent = label + ' ' + n
    minus.disabled = n === 0
    plus.disabled = n === max
    render(n)
  }
  for (const [b, delta] of [
    [minus, -1],
    [plus, 1],
  ] as const) {
    b.type = 'button'
    b.textContent = delta === 1 ? '＋' : '−'
    b.setAttribute('aria-label', (delta === 1 ? '增加' : '减少') + label)
    b.onclick = () => {
      n = Math.min(max, Math.max(0, n + delta))
      draw()
    }
  }
  draw()
  return () => n
}

function route(host: HTMLElement, labels: [string, string]) {
  return panel(
    host,
    'route',
    `<div class="life-road"><span class="life-bike"><svg viewBox="0 0 60 38" aria-hidden="true"><path fill="#ed931b" d="M4 4h23v19H4Z"/><path stroke="#905730" stroke-width="3" d="M15 5v7M5 12h21"/><path fill="#11868a" d="M27 10h15l11 12v8H27Z"/><path fill="#d4f7f6" d="M32 13h8l7 8H32Z"/><path stroke="#245066" stroke-width="4" d="M2 28h54"/><circle cx="14" cy="30" r="6" stroke="#245066" stroke-width="4" fill="white"/><circle cx="44" cy="30" r="6" stroke="#245066" stroke-width="4" fill="white"/></svg></span></div><div class="life-ends"><span>${labels[0]}</span><span>${labels[1]}</span></div>`,
  )
}

function job(title: string, prompt: string, hints: Job['hints'], why: string, mount: Job['mount']): Job {
  return { title, prompt, hints, why, mount }
}

function breakfast(stage: number, roll: ReturnType<typeof rng>): Job {
  const main = roll(6, 10),
    tea = roll(2, 4),
    prices = [main, main + 3, tea, tea + 1],
    target = main + tea + roll(0, 1) * 3 + roll(0, 1)
  const names = ['煎饼果子', '包子拼盘', '豆浆', '杏仁茶']
  if (stage === 0) {
    const first = target >= main + tea + 3 ? 1 : 0,
      second = target - prices[first] === tea ? 2 : 3
    return job(
      '刚好花完',
      `用 ${target} 元配一份早餐。上排选一种主食，下排选一种饮品，一元也不剩。`,
      ['先挑一种主食，从带的钱里减去它的价格。', '剩下的钱能正好买一杯饮品吗？不行就换种主食。'],
      `${names[first]} ${prices[first]} 元，${names[second]} ${prices[second]} 元，合起来正好 ${target} 元。`,
      (host) => {
        const take = shelf(
          host,
          names.map((n, i) => n + `<b>${prices[i]} 元</b>`),
          'meal',
        )
        return () => {
          const picked = take()
          if (picked.length !== 2) return '还要各选一份主食和饮品。'
          const sum = prices[picked[0]] + prices[picked[1]]
          return (
            sum === target ||
            (sum > target ? '这份早餐超了预算，试试便宜一点的搭配。' : '还有零钱，看看哪一样可以换。')
          )
        }
      },
    )
  }
  const a = roll(112, 195),
    d = roll(26, 79),
    b = a + d
  if (stage === 1) {
    const wrong = roll(0, 1)
    const correct = [a + b, d],
      labels = ['一共卖出', '下午多卖']
    return job(
      '找出写错的账',
      `上午卖出 ${a} 份煎饼，下午卖出 ${b} 份。两张小票中有一张把和与差弄混了。点出它，改好数字。`,
      ['把两堆合起来，和只数多出来的部分，用的算法一样吗？', '“一共”要相加，“多卖”要用下午的份数减上午的份数。'],
      `共卖出 ${a}＋${b}＝${a + b} 份。下午多卖了 ${b}−${a}＝${d} 份。`,
      (host) => {
        const take = shelf(
          host,
          labels.map((n, i) => n + `<b>${correct[i === wrong ? 1 - i : i]} 份</b>`),
          'one',
        )
        const value = numberField(host, '改成', '份')
        return () =>
          take()[0] !== wrong
            ? '再比较“一共”和“多卖”的意思，点出有误的小票。'
            : value() === correct[wrong] || '小票找对了，再按它问的数量算一次。'
      },
    )
  }
  return job(
    '补齐交班记录',
    `早餐铺卖了 ${b} 碗锅巴菜。豆腐脑比锅巴菜少卖 ${d} 碗。补齐两行销售记录。`,
    ['先找出卖得少的是哪一种。', '先减去少卖的碗数，再把两种早餐各卖的碗数相加。'],
    `豆腐脑卖了 ${b}−${d}＝${a} 碗。两种共卖出 ${a}＋${b}＝${a + b} 碗。`,
    (host) => {
      receipt(host, '早市交班单', [`锅巴菜　${b} 碗`, `豆腐脑　少 ${d} 碗`])
      const other = numberField(host, '豆腐脑', '碗'),
        total = numberField(host, '两种合计', '碗')
      return () =>
        other() !== a
          ? '豆腐脑少卖了一些，先用减法求出它的碗数。'
          : total() === a + b || '豆腐脑算对了，还要加上锅巴菜的碗数。'
    },
  )
}

function unitPrice(stage: number, roll: ReturnType<typeof rng>): Job {
  const price = roll(7, 15),
    n = roll(5, 11),
    total = price * n
  if (stage === 0)
    return job(
      '按订单装包子',
      `每份包子 ${price} 元。客人付了 ${total} 元，正好付清。用加减号装出他买的份数。`,
      ['想一想，付的钱里有几个单价？', '用总价除以每份的价钱，或者用乘法检查装好的数量。'],
      `${total}÷${price}＝${n}（份）。用 ${price}×${n}＝${total}（元）验算。`,
      (host) => {
        const tray = panel(host, 'buns')
        const count = stepper(host, '已装份数', 12, (value) => {
          tray.innerHTML = Array.from(
            { length: 12 },
            (_, i) => `<span class="${i < value ? 'life-loaded' : ''}">${icon(1)}</span>`,
          ).join('')
        })
        return () =>
          count() === n ||
          (count() * price > total
            ? '这些包子比客人付的钱更贵，收回几份。'
            : '还没装够。每多一份，价钱就多一个单价。')
      },
    )
  const boxes = roll(13, 23),
    cost = boxes * price
  const slot = boxes % 3
  if (stage === 1)
    return job(
      '擦掉错误的单价',
      `送来 ${boxes} 盒点心，共 ${cost} 元。店员把单价写成了 ${cost}×${boxes}。选出正确的算式，再算出每盒价钱。`,
      ['每盒一样贵，要把总钱数平均分。', '总价除以数量等于单价，结果应该比总价小。'],
      `${cost}÷${boxes}＝${price}，所以一盒 ${price} 元。反过来用单价乘盒数就得到总价。`,
      (host) => {
        const opts = [`${cost}−${boxes}`, `${boxes}÷${cost}`]
        const answer = `${cost}÷${boxes}`
        opts.splice(slot, 0, answer)
        const pick = choices(host, opts),
          value = numberField(host, '每盒', '元')
        return () =>
          opts[pick()] !== answer
            ? '每一盒分到多少钱？把总钱数放在除号前面。'
            : value() === price || '算式选对了。把你算的单价乘盒数，看看能不能对上总价。'
      },
    )
  const cheap = roll(0, 1),
    delta = roll(1, 3)
  const rates = cheap === 0 ? [price, price + delta] : [price + delta, price],
    qty = [6, 8]
  return job(
    '两家店的团购单',
    '要买 24 份早餐，每家都按整箱卖。选出总价更低的店，再填能省多少钱。',
    ['两家每箱的份数不同，不能光比较每箱的钱。', '可以先算每份多少钱。也可以分别算出买 24 份要几箱。'],
    `甲店每份 ${rates[0]} 元，乙店每份 ${rates[1]} 元。选${cheap === 0 ? '甲' : '乙'}店，每份省 ${delta} 元，24 份共省 ${delta * 24} 元。`,
    (host) => {
      const take = shelf(
        host,
        rates.map((p, i) => `${i ? '乙' : '甲'}店每箱 ${qty[i]} 份<b>每箱 ${qty[i] * p} 元</b>`),
        'one',
      )
      const saving = numberField(host, '共省', '元')
      return () =>
        take()[0] !== cheap
          ? '先按同样的份数比较两家店的价格，再点一家。'
          : saving() === delta * 24 || '店选对了，要算 24 份一共能省的钱。'
    },
  )
}

function delivery(stage: number, roll: ReturnType<typeof rng>): Job {
  const segment = roll(6, 10) * 10,
    speed = segment * 2,
    minutes = roll(2, 4),
    dist = speed * minutes
  if (stage === 0)
    return job(
      '把送餐车停对地方',
      `送餐车每分钟行 ${speed} 米，已经行了 ${minutes} 分钟。路上每一小段长 ${segment} 米。把车移到现在的位置，再填路程。`,
      ['先算车在一分钟里走了几小段。', '路程＝速度×时间。用路程除以每段的长度，看看该停在哪里。'],
      `${speed}×${minutes}＝${dist}（米），${dist}÷${segment}＝${minutes * 2}（段）。`,
      (host) => {
        const r = route(host, ['早餐铺', '第 8 段末尾'])
        const value = stepper(host, '走过的段数', 8, (i) => r.style.setProperty('--life-car', i * 12.5 + '%'))
        const length = numberField(host, '路程', '米')
        return () =>
          value() !== minutes * 2
            ? '车还没停对。一分钟走的路比一小段长。'
            : length() === dist || '位置对了，每段有多少米？'
      },
    )
  if (stage === 1) {
    const k = roll(35, 62),
      t = roll(3, 6),
      d = k * t
    return job(
      '送货单缺了什么',
      `货车 ${t} 小时行了 ${d} 千米，每小时行的路程一样。送货单把总路程当成了速度。改好数字，配上速度单位。`,
      ['速度说的是每一小时能行多远。', '总路程平均分成几份？单位里要同时说清路程和时间。'],
      `${d}÷${t}＝${k}。每小时行 ${k} 千米，写成 ${k} 千米/时。`,
      (host) => {
        receipt(host, '待修正的送货单', [`速度　${d} 千米`])
        const value = numberField(host, '正确速度'),
          unit = choices(host, ['千米', '千米/时', '小时'])
        return () =>
          value() !== k
            ? '求每一小时的路程，用总路程除以行驶的小时数。'
            : unit() === 1 || '数字对了，还要选出表示每小时行多远的单位。'
      },
    )
  }
  const start = roll(46, 54),
    ride = roll(15, 23),
    wait = roll(2, 5),
    end = start + ride + wait - 60
  return job(
    '送达时间的小秘密',
    `骑手早上 7 时 ${start} 分出发，路程 ${speed * ride} 米。骑行时每分钟走 ${speed} 米，途中另停 ${wait} 分钟。几时几分到？`,
    [
      '先求真正骑车的分钟数。停车的时间要算进用时。',
      '路程除以速度得到骑行时间。出发时的分钟加上全部用时，满 60 分就进 1 时。',
    ],
    `骑了 ${speed * ride}÷${speed}＝${ride} 分钟。加上停车共 ${ride + wait} 分钟。7 时 ${start} 分再过 ${ride + wait} 分钟是 8 时 ${end} 分。`,
    (host) => {
      route(host, [`7 时 ${start} 分`, '送到学校'])
      const hour = numberField(host, '到达时刻', '时'),
        minute = numberField(host, '分钟数', '分')
      return () =>
        hour() !== 8
          ? '从 7 时算起，满 60 分要进 1 时。'
          : minute() === end || '检查停车用时，再看进了 1 时后还剩多少分钟。'
    },
  )
}

function bulk(stage: number, roll: ReturnType<typeof rng>): Job {
  const per = roll(6, 9),
    boxes = roll(4, 8),
    baskets = roll(12, 21),
    tray = per * boxes
  if (stage === 0)
    return job(
      '给包装箱贴标签',
      `一盒 ${per} 块糕，一筐装 ${boxes} 盒。今天送 ${baskets} 筐。先点出求一筐有多少块的算式，再给整批糕贴上总数。`,
      ['先把一筐里的盒子数清，每盒都有同样多的糕。', '一盒的块数乘一筐的盒数，再乘总筐数。'],
      `一筐 ${per}×${boxes}＝${tray} 块，${baskets} 筐共有 ${tray}×${baskets}＝${tray * baskets} 块。`,
      (host) => {
        panel(host, 'parcel', Array.from({ length: boxes }, () => `<span>${icon(1)}${per} 块</span>`).join(''))
        const expr = `${per}×${boxes}`,
          opts = [`${boxes}×${baskets}`, `${per}＋${boxes}`]
        opts.splice(baskets % 3, 0, expr)
        const pick = choices(host, opts),
          num = numberField(host, '整批', '块')
        return () =>
          opts[pick()] !== expr
            ? '只看一筐，算它里面的糕有多少块。'
            : num() === tray * baskets || '一筐的算法对了，还要算上所有的筐。'
      },
    )
  const food = roll(8, 14),
    drink = roll(2, 5),
    people = roll(24, 48)
  if (stage === 1)
    return job(
      '补上漏收的钱',
      `${people} 人每人买一份 ${food} 元的主食和一杯 ${drink} 元的豆浆。点出数量写错的一行，再补上漏收的钱。`,
      ['每人都有饮品。看看小票里饮品的数量。', '只算漏掉的杯数，不要重复收已经算过的那杯。'],
      `少算了 ${people}−1＝${people - 1} 杯豆浆，要补 ${people - 1}×${drink}＝${(people - 1) * drink} 元。`,
      (host) => {
        const pick = choices(host, [`主食　${people} 份 × ${food} 元`, `豆浆　1 杯 × ${drink} 元`])
        const amt = numberField(host, '补收', '元')
        return () =>
          pick() !== 1
            ? '对照每人一份主食、一杯豆浆，检查两行数量。'
            : amt() === (people - 1) * drink || '一杯豆浆的钱已经收了，只补剩下的。'
      },
    )
  const remainder = roll(3, 8),
    box = roll(12, 21),
    full = roll(2, 6),
    unfilled = full * box + remainder,
    total = people * box + unfilled
  return job(
    '第二辆车装几筐',
    `早餐铺接到 ${total} 盒的订单。第一辆车装 ${people} 筐，每筐 ${box} 盒。第二辆车每筐也装 ${box} 盒，要送完剩下的货，至少还要几筐？`,
    ['先求第一辆车能送多少盒，再从订单里减去。', '剩下的盒数即使装不满一筐，也得占用一筐。'],
    `第一辆车送 ${people * box} 盒，还剩 ${unfilled} 盒。装满 ${full} 筐后还有 ${remainder} 盒，也要占一筐，至少再装 ${full + 1} 筐。`,
    (host) => {
      receipt(host, '派车记录', [`订单　${total} 盒`, `首车　${people} 筐`])
      const left = numberField(host, '还剩', '盒'),
        extra = numberField(host, '至少再装', '筐')
      return () =>
        left() !== unfilled
          ? '每筐盒数乘筐数，再从订单总数里减掉。'
          : extra() === full + 1 || '先求能装满几筐，别忘了没装满的那一筐。'
    },
  )
}

function budget(stage: number, roll: ReturnType<typeof rng>): Job {
  const price = roll(12, 24) * 10,
    boxes = roll(2, 5) * 10,
    cap = price * boxes,
    dir = roll(0, 1) ? 1 : -1
  if (stage === 0) {
    const a = price + dir * roll(1, 3),
      b = boxes + dir
    const tooMuch = dir === 1
    return job(
      '预算够不够',
      `每箱 ${a} 元，买 ${b} 箱。用 ${price}×${boxes} 估一估，带 ${cap} 元够不够？把估算方向和结论配起来。`,
      ['把单价和箱数分别与估算用的两个数比较。', '两个数都估大，估出的积就偏大。都估小，估出的积就偏小。'],
      `${price}×${boxes}＝${cap}。实际单价和箱数都更${tooMuch ? '大' : '小'}，实际总价就更${tooMuch ? '高' : '低'}，钱${tooMuch ? '不够' : '够用'}。`,
      (host) => {
        receipt(host, '估算单', [`${a} 元 → ${price} 元`, `${b} 箱 → ${boxes} 箱`])
        const cmp = choices(host, ['都往大估', '都往小估']),
          res = choices(host, ['钱不够', '钱够用'])
        return () =>
          cmp() !== Number(tooMuch)
            ? '看箭头右边的两个数，都变大了还是都变小了？'
            : res() !== Number(!tooMuch)
              ? '估算结果正好是预算，实际要花的钱在哪一边？'
              : true
      },
    )
  }
  if (stage === 1) {
    const real = (price - 2) * (boxes - 1),
      wallet = cap - 50
    return job(
      '别被估算骗了',
      `买 ${boxes - 1} 箱货，每箱 ${price - 2} 元。小津把价格和箱数都估大，算出 ${cap} 元，就说带 ${wallet} 元不够。你同意吗？实际总价是多少？`,
      ['估出来的钱比实际总价多。如果这个估计超过预算，能立刻下结论吗？', '用原来的单价和箱数相乘，再跟带的钱比。'],
      `实际要 ${price - 2}×${boxes - 1}＝${real} 元，比带的钱少 ${wallet - real} 元。往大估超出了预算，实际却够用。`,
      (host) => {
        const pick = choices(host, ['同意，钱不够', '不同意，够用']),
          sum = numberField(host, '实际总价', '元')
        return () =>
          sum() !== real
            ? '请用原来的两个数精算，不要用估出的数。'
            : pick() === 1 || '已算出实际总价，再和带的钱比较。'
      },
    )
  }
  const values = [roll(110, 140), roll(62, 89), roll(151, 183), roll(29, 48)]
  const names = ['煎饼', '包子', '豆浆', '杏仁茶']
  const question = job(
    '你来出道题',
    '选两样早餐，再选问法，给下一班店员出一道题。你也要算一遍，留好答案。',
    ['可以问两种合起来多少份，也可以问哪种多卖了多少份。', '求总数就相加。求相差就用大数减小数。'],
    `同一张销售单可以提出很多问题。例如煎饼和包子合卖 ${values[0] + values[1]} 份，煎饼比包子多卖 ${values[0] - values[1]} 份。`,
    (host) => {
      const items = shelf(
        host,
        names.map((n, i) => `${n}<b>${values[i]} 份</b>`),
        'pair',
      )
      const op = choices(host, ['合计卖几份？', '相差几份？'])
      const value = numberField(host, '我的答案', '份')
      return () => {
        const [a, b] = items()
        if (b === undefined || op() === -1) return '选好两种早餐，再选一个想问的问题。'
        const correct = op() === 0 ? values[a] + values[b] : Math.abs(values[a] - values[b])
        if (value() !== correct)
          return op() === 0 ? '问题问的是合计，要把两样的份数加起来。' : '问题问的是相差，用大数减小数。'
        const [big, small] = values[a] > values[b] ? [a, b] : [b, a]
        question.why =
          op() === 0
            ? `${names[a]}和${names[b]}一共卖出 ${values[a]}＋${values[b]}＝${correct} 份。`
            : `${names[big]}比${names[small]}多卖 ${values[big]}−${values[small]}＝${correct} 份。`
        return true
      }
    },
  )
  return question
}

export const shop: Maker = (group, stage, seed) => {
  if (!Number.isInteger(group) || group < 0 || group >= shopGroups.length || ![0, 1, 2].includes(stage))
    throw new RangeError('Invalid shop task')
  // A stride of 985 separates adjacent seeds by over one third of the RNG's
  // range for the first eight draws. Even small menus then get fresh prices.
  return [breakfast, unitPrice, delivery, bulk, budget][group](
    stage,
    rng(2654435761 + Math.imul(seed - 1, 985) + group * 1213 + stage * 131),
  )
}
