import { numberField, rng, type Job, type Maker } from './types.ts'

export const bankGroups = ['含零读写', '计数单位', '比较大小', '万亿改写', '近似范围']
const cn = '零一二三四五六七八九'
const places = ['千万', '百万', '十万', '万', '千', '百', '十', '个']
const groupDigits = (n: number) => String(n).replace(/\B(?=(\d{4})+(?!\d))/g, ' ')

// Read each four-digit section separately. A zero can bridge one or several empty places.
export function readAmount(n: number): string {
  if (n === 0) return '零'
  let out = '',
    omitted = false
  for (const [scale, suffix] of [
    [100000000, '亿'],
    [10000, '万'],
    [1, ''],
  ] as const) {
    const part = Math.floor(n / scale) % 10000
    if (!part) {
      if (out) omitted = true
      continue
    }
    if (out && (omitted || part < 1000)) out += '零'
    let word = '',
      gap = false
    for (const [i, d] of [...String(part).padStart(4, '0')].entries()) {
      if (d === '0') {
        if (word) gap = true
        continue
      }
      if (gap) word += '零'
      if (out || word || i !== 2 || d !== '1') word += cn[Number(d)]
      word += ['千', '百', '十', ''][i]
      gap = false
    }
    out += word + suffix
    omitted = false
  }
  return out
}

export function roundingBand(center: number, scale: number): [number, number] {
  return [center - scale / 2, center + scale / 2 - 1]
}

function card(host: HTMLElement, kind = 'num-board', html = '') {
  const el = document.createElement('div')
  el.className = kind
  el.innerHTML = html
  host.append(el)
  return el
}
function key(host: HTMLElement, label: string, act: () => void, name = label) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'num-key'
  b.textContent = label
  b.setAttribute('aria-label', name)
  b.onclick = act
  host.append(b)
  return b
}
function field(host: HTMLElement, label: string, unit: string, wanted: number, wrong: string) {
  const val = numberField(host, label, unit)
  return () => (!Number.isFinite(val()) ? '请用数字填好“' + label + '”。' : val() === wanted || wrong)
}
// Every sign, unit or label has its own switch. No answer is hidden in a DOM attribute.
function switches(host: HTMLElement, rows: [string, string, string][], options: string[]) {
  const board = card(host)
  const state = rows.map((row) => row[1])
  for (const [i, [left, current, right]] of rows.entries()) {
    const row = card(board, 'num-switch', '<span>' + left + '</span>')
    const b = key(
      row,
      current,
      () => {
        state[i] = options[(options.indexOf(state[i]) + 1) % options.length]
        b.textContent = state[i]
        b.setAttribute('aria-label', left + '，当前' + state[i] + '，点按切换')
      },
      left + '，当前' + current + '，点按切换',
    )
    card(row, 'num-side', right)
  }
  return state
}
function writing(stage: number, seed: number): Job {
  const pick = rng(seed * 314159)
  const [a, b, c, d] = seed === 1 ? [3, 4, 8, 2] : [pick(2, 9), pick(1, 9), pick(1, 9), pick(1, 9)]
  if (stage === 0) {
    const goal = a * 10000000 + b * 10000 + c * 10
    return {
      title: '开金库的八位密码',
      prompt: '点数位，再按数字键。密码里有 ' + a + ' 个千万、' + b + ' 个万和 ' + c + ' 个十，其余位留 0。',
      hints: ['从右往左数，每四个数位是一组。', '千万在左边第一格，万在左边第四格。十位紧挨着个位。'],
      why: groupDigits(goal) + ' 读作' + readAmount(goal) + '。空位用 0 占住，不能挤掉。',
      mount(host) {
        const board = card(host, 'num-board num-safe')
        const ribbon = card(board, 'num-ribbon')
        const digits = Array(8).fill(0)
        let active = 0
        const cells = places.map((name, i) => {
          const button = key(ribbon, '', () => {
            active = i
            paint()
          })
          button.innerHTML = '<small>' + name + '</small><b></b>'
          return button
        })
        function paint() {
          cells.forEach((btn, i) => {
            btn.querySelector('b')!.textContent = String(digits[i])
            btn.setAttribute('aria-pressed', String(active === i))
            btn.setAttribute('aria-label', places[i] + '位，' + digits[i])
          })
        }
        const pad = card(board, 'num-pad')
        for (let k = 0; k < 10; k++)
          key(pad, String(k), () => {
            digits[active] = k
            active = (active + 1) % 8
            paint()
          })
        paint()
        return () => {
          const diff = digits.findIndex((digit, i) => digit !== Number(String(goal)[i]))
          return diff === -1 || '钥匙卡住了，再看一眼' + places[diff] + '位。'
        }
      },
    }
  }
  if (stage === 1) {
    const n = [
      a * 100000000 + b * 1000000 + c * 1000 + d * 10,
      a * 100000000 + b * 10000000 + c * 100 + d,
      a * 100000000 + b * 100000 + c * 1000 + d * 100,
    ][(seed - 1) % 3]
    const reading = readAmount(n)
    const chunks = reading.match(/[一二三四五六七八九][十百千万亿]*/g)!
    const expected: boolean[] = []
    let start = chunks[0].length
    for (const chunk of chunks.slice(1)) {
      const zero = reading[start] === '零'
      expected.push(zero)
      start += chunk.length + Number(zero)
    }
    return {
      title: '修好播音喇叭',
      prompt: '播音员读错了 ' + groupDigits(n) + '。点小方框补上或去掉“零”，让喇叭读对。',
      hints: ['从亿级读到万级，再读个级。每级末尾的 0 不单独读。', '中间连续空了几个数位，往往只要读一个“零”。'],
      why: groupDigits(n) + ' 读作' + reading + '。',
      mount(host) {
        const board = card(host)
        card(board, 'num-ticket', groupDigits(n))
        const slots = card(board, 'num-words')
        const got = expected.map((_, i) => i === 1)
        chunks.forEach((chunk, i) => {
          if (i) {
            const j = i - 1
            const button = key(slots, '', () => {
              got[j] = !got[j]
              paint()
            })
            function paint() {
              button.textContent = got[j] ? '零' : '·'
              button.setAttribute('aria-label', chunk + '前的零')
              button.setAttribute('aria-pressed', String(got[j]))
            }
            paint()
          }
          slots.append(chunk)
        })
        return () => {
          const i = got.findIndex((x, j) => x !== expected[j])
          return i < 0 || '试着从“' + chunks[i] + '”读到“' + chunks[i + 1] + '”，中间该读零吗？'
        }
      },
    }
  }
  const n = a * 1000000000 + b * 100000 + c * 100 + d
  return {
    title: '海底电报',
    prompt: '珍珠送进仓库了。把电报里用汉字写的数改成完整的阿拉伯数字。',
    hints: ['先在“亿”和“万”后面分开。', '亿级写好后，万级和个级各占四格，不够就从左边补 0。'],
    why: readAmount(n) + '，分成三级是 ' + groupDigits(n) + '。',
    mount(host) {
      card(host, 'num-board num-radio', '“' + readAmount(n) + '”')
      return field(host, '珍珠总数', '颗', n, '把你写的数字从右往左每四位分一组，再和电报对一对。')
    },
  }
}

function counting(stage: number, seed: number): Job {
  const pick = rng(seed * 8779)
  const big = pick(12, 17),
    small = pick(13, 18),
    count = big * 10 + small
  if (stage === 0)
    return {
      title: '十枚换一枚',
      prompt: '把贝壳币换成更大的面额。每种都剩不到 10 枚时，数一数手里一共还有几枚币。',
      hints: ['10 枚百万币可换 1 枚千万币。', '千万币也够换一次。换好后，只加三堆硬币的枚数。'],
      why: count + ' 个百万是 1 亿、' + (Math.floor(count / 10) % 10) + ' 个千万和 ' + (count % 10) + ' 个百万。',
      mount(host) {
        const board = card(host, 'num-board num-bundles')
        const piles = [0, big, small],
          names = ['亿', '千万', '百万']
        const boxes = names.map((name, i) => {
          const pile = card(board, 'num-pile', '<b>' + name + '</b><div></div><strong></strong>')
          const b = i
            ? key(
                pile,
                '换 10 枚',
                () => {
                  if (piles[i] < 10) return
                  piles[i] -= 10
                  piles[i - 1]++
                  paint()
                },
                '用10枚' + name + '币换1枚' + names[i - 1] + '币',
              )
            : null
          return { pile, b }
        })
        function paint() {
          boxes.forEach(({ pile, b }, i) => {
            pile.querySelector('div')!.innerHTML = '<i></i>'.repeat(piles[i])
            pile.querySelector('strong')!.textContent = piles[i] + ' 枚'
            if (b) b.disabled = piles[i] < 10
          })
        }
        paint()
        const check = field(
          host,
          '换好后共',
          '枚',
          1 + (Math.floor(count / 10) % 10) + (count % 10),
          '把三堆的枚数相加，面额不用加。',
        )
        return () => (piles.some((x) => x >= 10) ? '还有一堆至少 10 枚，能再换一次。' : check())
      },
    }
  if (stage === 1) {
    const units = ['万', '十万', '百万', '千万', '亿']
    const rows = (
      seed % 2
        ? [
            [4, 0],
            [3, 2],
            [4, 2],
          ]
        : [
            [4, 1],
            [2, 0],
            [4, 3],
          ]
    ).map(([high, low]) => ({
      left: '1 ' + units[high],
      right: '个' + units[low],
      rate: String(10 ** (high - low)),
    }))
    return {
      title: '兑换牌接错线',
      prompt: '兑换牌的数字乱了。点蓝色数字，修好三条兑换规则。',
      hints: ['相邻两个计数单位之间，进率是 10。', '从万到亿，经过十万、百万、千万，共走四步。每走一步就添一个 0。'],
      why: rows.map((r) => r.left + ' = ' + r.rate + ' ' + r.right).join('，') + '。',
      mount(host) {
        const v = switches(
          host,
          rows.map((r) => [r.left + ' =', '10', r.right]),
          ['10', '100', '1000', '10000'],
        )
        return () => {
          const wrong = rows.findIndex((r, i) => r.rate !== v[i])
          return wrong < 0 || '第 ' + (wrong + 1) + ' 行的两个计数单位之间隔了几步？'
        }
      },
    }
  }
  const coins = 2 + ((seed + 4) % 6),
    boats = seed === 1 ? 11 : pick(6, 14),
    start = 10000 - coins * boats
  return {
    title: '第一亿颗贝壳',
    prompt: '收藏馆里已有 ' + start + ' 万颗贝壳。每船再送 ' + coins + ' 万颗，正好凑到 1 亿要几船？',
    hints: ['先把 1 亿换成多少个万。', '拿 10000 万减去已有的数量，再看看相差几个 ' + coins + ' 万。'],
    why: '1 亿是 10000 万。还差 ' + coins * boats + ' 万，每船 ' + coins + ' 万，正好 ' + boats + ' 船。',
    mount(host) {
      card(host, 'num-board num-track', '<b>' + start + ' 万</b><span>＋ ? 船</span><b>1 亿</b>')
      return field(host, '还要', '船', boats, '试着把这些船送来的贝壳加回去，能正好达到 10000 万吗？')
    },
  }
}

function compare(stage: number, seed: number): Job {
  const pick = rng(seed * 31879)
  const start = pick(3, 8) * 1000000 + pick(1, 8) * 10000
  if (stage === 0) {
    const sorted = [start - 1, start + 89, start + 809, (start + 8) * 10]
    return {
      title: '小到大的通行证',
      prompt: '把四张通行证按号码从小到大排好。先点一张，再点另一张就能交换。',
      hints: ['先比号码有几位，再从最高位往右看。', '位数相同时，只要找到第一处不同的数字，就能分出大小。'],
      why: sorted.join(' ＜ ') + '。多一位的号码排在最后。',
      mount(host) {
        const board = card(host, 'num-board num-sort')
        const list = [sorted[2], sorted[3], sorted[1], sorted[0]]
        let selected = -1
        const buttons = list.map((_, i) =>
          key(board, '', () => {
            if (selected === -1) selected = i
            else {
              ;[list[selected], list[i]] = [list[i], list[selected]]
              selected = -1
            }
            paint()
          }),
        )
        function paint() {
          buttons.forEach((b, i) => {
            b.innerHTML = '<small>' + (i + 1) + '</small>' + groupDigits(list[i])
            b.setAttribute('aria-label', '第' + (i + 1) + '张，' + list[i])
            b.setAttribute('aria-pressed', String(i === selected))
          })
        }
        paint()
        return () => {
          const i = list.findIndex((x, j) => j > 0 && x < list[j - 1])
          return i < 0 || '第 ' + i + ' 张比下一张还大，试试交换它们。'
        }
      },
    }
  }
  if (stage === 1) {
    const k = start / 10000
    const rows: [string, string, string][] = [
      [k + ' 万', '＞', String(start + 9)],
      [String(start), '＜', k + ' 万'],
      [String(start - 100), '＝', String(start - 1000)],
    ]
    const cuts = (seed - 1) % 3
    rows.push(...rows.splice(0, cuts))
    const signs = ['＜', '＝', '＞']
    signs.push(...signs.splice(0, cuts))
    return {
      title: '会转弯的比较灯',
      prompt: '三盏灯的方向都不对。点符号，换成正确的“＞”“＜”或“＝”。',
      hints: ['左右两边的单位一样吗？', '把 ' + k + ' 万写成 ' + start + '，再从最高位比起。'],
      why: rows.map(([left, , right], i) => left + ' ' + signs[i] + ' ' + right).join('，') + '。',
      mount(host) {
        const state = switches(host, rows, ['＜', '＝', '＞'])
        return () => {
          const i = signs.findIndex((s, j) => s !== state[j])
          return i < 0 || '再看看第 ' + (i + 1) + ' 盏灯，先统一单位再比较。'
        }
      },
    }
  }
  const top = pick(2, 8),
    tail = seed % 2 ? 920 : 150
  const limit = start + top * 1000 + 543
  const low = start + tail
  const digit = top - Number(low + top * 1000 >= limit)
  const mask = String(start / 10000) + '□' + String(low % 1000)
  return {
    title: '修复被水泡掉的数字',
    prompt: '这张小票的号码比右边的小。方框里最大能填几？',
    hints: ['方框在千位。先让两边千位相同。', '如果千位相同，比较后面的三位。左边已经太大，就把千位减 1。'],
    why: low + digit * 1000 + ' ＜ ' + limit + '，若填 ' + (digit + 1) + ' 就太大了。',
    mount(host) {
      card(host, 'num-board num-ticket', mask + ' ＜ ' + limit)
      const val = numberField(host, '最大数字')
      return () => {
        const n = val()
        if (!(n >= 0 && n <= 9)) return '只能填 0 到 9 中的一个数字。'
        return n === digit || (n < digit ? '号码确实更小。能再试一个更大的数字吗？' : '这个号码已经太大了。')
      }
    },
  }
}

function rewrite(stage: number, seed: number): Job {
  const pick = rng(seed * 21929)
  const n = pick(2, 8) * 100 + pick(1, 8),
    m = pick(12, 89)
  if (stage === 0) {
    const rows = [
      [n * 10000, '万'],
      [m * 100000000, '亿'],
    ] as const
    return {
      title: '把长货签折短',
      prompt: '第一张折成用“万”作单位，第二张用“亿”。点一次货签，收起末尾四个 0；再点到底可还原。',
      hints: ['每收起四个 0，就从个换成万，或从万换成亿。', '1 亿是 1 万个万，第二张要折两次。'],
      why: n * 10000 + ' = ' + n + ' 万，' + m * 100000000 + ' = ' + m + ' 亿。折好后数量不变。',
      mount(host) {
        const board = card(host, 'num-board num-tags')
        const folded = [0, 0]
        rows.forEach(([amount, unit], i) => {
          const b = key(board, '', () => {
            folded[i] = (folded[i] + 1) % (i + 2)
            draw()
          })
          function draw() {
            const text = groupDigits(amount / 10000 ** folded[i]) + ['', ' 万', ' 亿'][folded[i]]
            b.innerHTML = '<small>换成' + unit + '</small><b>' + text + '</b><span>↻</span>'
            b.setAttribute('aria-label', text + '，点按折成' + unit)
          }
          draw()
        })
        return () => (folded[0] === 1 && folded[1] === 2) || '看看两张货签右边的单位，都换好了吗？'
      },
    }
  }
  if (stage === 1) {
    const bad = (seed - 1) % 3
    const rows = [
      [n, '万'],
      [m, '亿'],
      [n * 10, '万'],
    ] as const
    return {
      title: '找出多印的零',
      prompt: '三张票里有一张，等号右边多印了一个 0。点出错票，再把右边的数字改好。',
      hints: ['“万”替代末尾四个 0，“亿”替代末尾八个 0。', '只收起单位需要的 0，前面数字中间的 0 要保留。'],
      why:
        rows
          .map(([value, unit]) => value * (unit === '万' ? 10000 : 100000000) + ' = ' + value + ' ' + unit)
          .join('，') + '。',
      mount(host) {
        const board = card(host, 'num-board num-tags')
        let chosen = -1
        const labels = rows.map(([value, unit], i) =>
          key(
            board,
            String(value * (unit === '万' ? 10000 : 100000000)) +
              ' = ' +
              (i === bad ? value * 10 : value) +
              ' ' +
              unit,
            () => {
              chosen = i
              labels.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
            },
          ),
        )
        const val = field(host, '改后的数字', '', rows[bad][0], '单位保留，只把右边多印的一个 0 去掉。')
        return () => (chosen < 0 ? '先点一张印错的票。' : chosen !== bad ? '这张票的数值没变，再找一找。' : val())
      },
    }
  }
  const sum = m * 10000 + n
  return {
    title: '合并两座金库',
    prompt: '一座金库有 ' + m + ' 亿枚金币，另一座有 ' + n + ' 万枚。请你把总数用两种方式记下来。',
    hints: ['把亿换成万，再相加。', m + ' 亿是 ' + m * 10000 + ' 万。去掉“万”字时别忘了补 4 个 0。'],
    why: m + ' 亿加 ' + n + ' 万，共 ' + sum + ' 万枚，也就是 ' + sum * 10000 + ' 枚。',
    mount(host) {
      const a = field(host, '按万记', '万枚', sum, '先把两座金库的单位都换成万。')
      const b = field(host, '完整数字', '枚', sum * 10000, '按万记的数量正确，完整数字的末尾还有几位？')
      return () => {
        const result = a()
        return result === true ? b() : result
      }
    },
  }
}

function bounds(stage: number, seed: number): Job {
  const center = seed === 1 ? 7 : rng(seed * 2791)(11, 87)
  const scale = stage === 2 ? 100000000 : 10000,
    unit = stage === 2 ? '亿' : '万'
  const [left, right] = roundingBand(center * scale, scale)
  const round = (n: number) => Math.round(n / scale) + ' ' + unit
  const goal = center + ' ' + unit
  const why = '从 ' + left + ' 到 ' + right + '，四舍五入都是 ' + goal + '。再小 1 或大 1 就进了相邻的货舱。'
  if (stage === 0)
    return {
      title: '近似数的两扇闸门',
      prompt: '四舍五入到万位，约是 ' + goal + '的整数都要进舱。调两扇闸门，找出最小和最大的数。',
      hints: ['千位是 5 就进一，千位是 4 就舍去。', '把左闸调到刚能进这一舱的数。右闸再大 1，就要进下一舱。'],
      why,
      mount(host) {
        const board = card(host, 'num-board num-locks')
        const values = [left - 1, right + 1]
        values.forEach((_, i) => {
          const title = i ? '最大' : '最小'
          const row = card(board, 'num-lock')
          const less = key(row, '−', () => move(-1), title + '数减1')
          const info = card(row, 'num-gate')
          const more = key(row, '＋', () => move(1), title + '数加1')
          function move(step: number) {
            values[i] += step
            less.disabled = values[i] <= (i ? right : left) - 3
            more.disabled = values[i] >= (i ? right : left) + 3
            info.innerHTML =
              '<small>' + title + '</small><b>' + values[i] + '</b><span>约 ' + round(values[i]) + '</span>'
          }
          move(0)
        })
        return () =>
          values[0] !== left
            ? values[0] < left
              ? '左闸还在前一舱。'
              : '左闸再减 1，还能进这一舱吗？'
            : values[1] !== right
              ? values[1] > right
                ? '右闸已经进了下一舱。'
                : '右闸再加 1，还能留在这一舱吗？'
              : true
      },
    }
  if (stage === 1) {
    const tags = [right, left - 1, right + 1, left]
    return {
      title: '相差一颗的货袋',
      prompt: '分拣机把四袋珍珠全送进了 ' + goal + '舱。四舍五入到万位，点右边的舱号，把分错的改过来。',
      hints: ['先看每袋的千位。', '看清万位，再按千位四舍五入。一个 9 变成 0，有时会产生进位。'],
      why: tags.map((x) => x + ' ≈ ' + round(x)).join('，') + '。',
      mount(host) {
        const v = switches(
          host,
          tags.map((x) => [x + ' 颗 →', goal, '舱']),
          [center - 1, center, center + 1].map((x) => x + ' 万'),
        )
        return () => {
          const i = tags.findIndex((n, i) => round(n) !== v[i])
          return i < 0 || '再看看 ' + tags[i] + ' 的千位，该不该向万位进 1？'
        }
      },
    }
  }
  return {
    title: '海星档案的秘密',
    prompt: '档案袋只写着“约 ' + goal + '颗”。原数是整数，四舍五入到亿位。最少和最多各有多少颗？',
    hints: ['这次要看千万位，千万位满 5 就进一。', '最小数刚从上一亿进上来，最大数比能进到下一亿的第一个数少 1。'],
    why,
    mount(host) {
      const a = field(host, '最少', '颗', left, '再检查左边界，减 1 后应当落入前一亿。')
      const b = field(host, '最多', '颗', right, '右边界加 1，应刚好进到下一亿。')
      return () => {
        const result = a()
        return result === true ? b() : result
      }
    },
  }
}

export const bank: Maker = (group, stage, seed) => [writing, counting, compare, rewrite, bounds][group](stage, seed)
