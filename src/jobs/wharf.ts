import { choices, numberField, type Job } from './types.ts'

// All values in the stained-glass workshop are integer hundredths.
export function mosaicOrder(seed: number) {
  const blue = [35, 7, 43, 26, 9, 38, 5, 27][(seed - 1) % 8]
  const gold = [20, 40, 8, 35, 59, 24, 17, 33][(seed - 1) % 8]
  return { blue, gold, blank: 100 - blue - gold }
}
export function mosaic(seed: number, save: (tiles: number[]) => void): Job {
  const { blue, gold, blank } = mosaicOrder(seed)
  const palette = ['白', '蓝', '金']
  return {
    title: '百格调色盘',
    prompt:
      '帮游乐码头做彩窗。整面窗是 1，蓝色占 ' + blue / 100 + '，金色占 ' + gold / 100 + '，其余留白。画什么都可以！',
    hints: [
      '整面窗分成 100 格，每格是 0.01，横着一整行是 0.1。',
      '先把两种小数分别看成几个百分之一，再用总格数减去涂好的格数。',
    ],
    why:
      '蓝色 ' +
      blue +
      ' 格，金色 ' +
      gold +
      ' 格，剩下 ' +
      blank +
      ' 格是白色。三部分合起来刚好是 1。你的作品已装在游乐码头。',
    mount(el) {
      const tiles = Array<number>(100).fill(0)
      const kit = document.createElement('div')
      kit.className = 'stained-glass'
      kit.innerHTML =
        '<div class="window-tools">' +
        [1, 2, 0].map((k) => '<button data-ink="' + k + '"><i></i>' + palette[k] + ' <b></b></button>').join('') +
        '</div><div class="window-pane"></div><small>点一下涂一格，也可以按住滑动。选白色可以擦掉。</small>'
      el.append(kit)
      const tools = Array.from(kit.querySelectorAll('button'))
      const pane = kit.querySelector<HTMLElement>('.window-pane')!
      let brush = 1
      const update = () =>
        tools.forEach((b) => {
          const n = Number(b.dataset.ink)
          b.setAttribute('aria-pressed', String(brush === n))
          b.querySelector('b')!.textContent = n === 0 ? '擦除' : String(tiles.filter((c) => n === c).length)
        })
      for (const b of tools)
        b.onclick = () => {
          brush = Number(b.dataset.ink)
          update()
        }
      const paint = (i: number) => {
        tiles[i] = brush
        const b = pane.children[i] as HTMLButtonElement
        b.dataset.ink = String(brush)
        b.setAttribute(
          'aria-label',
          1 + Math.floor(i / 10) + ' 行 ' + (1 + (i % 10)) + ' 列，' + palette[brush] + '色',
        )
      }
      const cells = Array.from({ length: 100 }, (_, i) => {
        const b = document.createElement('button')
        b.setAttribute('aria-label', 1 + Math.floor(i / 10) + ' 行 ' + (1 + (i % 10)) + ' 列，白色')
        b.onclick = (e) => {
          if (!e.detail) {
            paint(i)
            update()
          }
        }
        pane.append(b)
        return b
      })
      let last = -1,
        pointer = -1
      function move(e: PointerEvent) {
        if (pointer !== e.pointerId) return
        const target = document.elementFromPoint(e.clientX, e.clientY)
        const i = cells.indexOf(target as HTMLButtonElement)
        if (i < 0 || last === i) return
        if (last >= 0) {
          const x = last % 10,
            y = Math.floor(last / 10),
            dx = (i % 10) - x,
            dy = Math.floor(i / 10) - y
          const n = Math.max(Math.abs(dx), Math.abs(dy))
          for (let k = 1; k < n; k++) paint(Math.round(y + (k * dy) / n) * 10 + Math.round(x + (k * dx) / n))
        }
        paint(i)
        last = i
        update()
      }
      pane.onpointerdown = (e) => {
        if (!e.isPrimary) return
        e.preventDefault()
        pointer = e.pointerId
        pane.setPointerCapture(pointer)
        last = -1
        move(e)
      }
      pane.onpointermove = move
      pane.onlostpointercapture = () => {
        last = pointer = -1
      }
      update()
      const left = numberField(el, '还剩', '个 0.01')
      return () => {
        if (tiles.filter((t) => t === 1).length !== blue)
          return '再看蓝色。小数点后第一位表示十分之几，第二位表示百分之几。'
        if (tiles.filter((t) => t === 2).length !== gold) return '蓝色调好了，再把金色的小数换成百分之一的个数。'
        if (left() !== blank) return '彩窗画好了！再算一算白色部分有多少个百分之一。'
        save(tiles.slice())
        return true
      }
    },
  }
}

export function gateOrder(seed: number) {
  const a = [25, 125, 48, 32, 64, 75][(seed - 1) % 6]
  const b = [36, 17, 59, 72, 34, 43][(seed - 1) % 6]
  const c = 100 - b
  const n = 12 + ((seed - 1) % 11),
    divisor = 4 + (seed % 6)
  return { a, b, c, n, divisor, shipment: a * 100 - n }
}
export function gate(seed: number): Job {
  const { a, b, c, n, divisor, shipment } = gateOrder(seed)
  const shipmentLabel = n * divisor + ' ÷ ' + divisor
  return {
    title: '三道机关门',
    prompt:
      '两队的船数不同，每条船计划装的灯笼一样多。出发前要留一些灯笼给码头。先选能把两队合起来算的式子，再按顺序打开三道门。',
    hints: [
      '两项乘法中，每条船都装同样多的灯笼。用相同的数乘两队的船数之和。',
      '有括号先算括号里的。两边的乘法和除法算完，最后才做减法。',
    ],
    why:
      a + ' × (' + b + ' + ' + c + ') 是 ' + a * 100 + '，码头留下 ' + n + ' 个，两队实际运走 ' + shipment + ' 个。',
    mount(el) {
      const formula = document.createElement('div')
      formula.className = 'gate-expression'
      formula.textContent = a + ' × ' + b + ' + ' + a + ' × ' + c + ' − ' + shipmentLabel
      el.append(formula)
      const lines = [a + ' × (' + b + ' + ' + c + ')', '(' + a + ' + ' + b + ') × ' + c, a + ' × ' + b + ' + ' + c]
      const order = [0, 1, 2].map((i) => (i + seed) % 3)
      const pick = choices(
        el,
        order.map((i) => lines[i] + ' − ' + shipmentLabel),
      )
      const first = numberField(el, '① 两队共有', '条船')
      const second = numberField(el, '② 码头留下', '个')
      const third = numberField(el, '③ 实际运走', '个')
      return () =>
        order[pick()] !== 0
          ? '试着把括号展开，看看两项乘法有没有变。'
          : first() !== 100
            ? '先把两队的船数加在一起。'
            : second() !== n
              ? '留在码头的数量要先算除法。'
              : third() === shipment || '别忘了用装载总数减去留下的数量。'
    },
  }
}

export function bridgeOrder(seed: number) {
  const i = (seed - 1) % 4
  const height = [3, 4, 2, 5][i]
  const x = [4, 2, 6, 4][i]
  const kinds = ['等腰', '左端是直角的', '右端是直角的', '等腰']
  return { height, x, kind: kinds[i], bars: [3 + i, 5 + i], min: 3, max: 7 + 2 * i }
}
export function bridge(seed: number): Job {
  const { height, x, kind, bars, min, max } = bridgeOrder(seed)
  return {
    title: '拉索三角桥',
    prompt: '点格点，拉出一个' + kind + '三角形。以黄色桥面为底，高要有 ' + height + ' 格。再为另一座小桥挑钢索。',
    hints: [
      '高要垂直于底。先从桥面往上数格子，再想桥塔应该靠左、居中还是靠右。',
      '两条边的长度和必须大于第三边，长度差必须小于第三边。钢索只取整米。',
    ],
    why:
      '桥塔离桥面 ' +
      height +
      ' 格。另一座桥的第三边要大于 ' +
      (min - 1) +
      ' 米，又小于 ' +
      (max + 1) +
      ' 米，所以整米数最小是 ' +
      min +
      '，最大是 ' +
      max +
      '。',
    mount(el) {
      const chart = document.createElement('div')
      chart.className = 'cable-bridge'
      chart.innerHTML =
        '<svg viewBox="0 -15 270 210" aria-hidden="true"><defs><pattern id="rivet-grid" width="30" height="30" patternUnits="userSpaceOnUse" x="15" y="0"><path d="M30 0H0V30" fill="none" stroke="#aed7e9" stroke-width="1.8" /></pattern></defs><rect x="0" y="0" width="270" height="180" fill="url(#rivet-grid)" /><path d="M0 182H270V210H0Z" fill="#7bd5ed"/><path d="M75 180V210 M195 180V210" stroke="#168098" stroke-width="12"/><path d="M5 180H265" stroke="#835d32" stroke-width="9"/><path d="M75 180H195" stroke="#ffb02e" stroke-width="7"/><circle cx="75" cy="180" r="6" fill="#b1421f"/><circle cx="195" cy="180" r="6" fill="#b1421f"/><path class="cables" fill="#ffeb944d" stroke="#d04e27" stroke-width="4" stroke-linejoin="round"/></svg>'
      el.append(chart)
      let a = -1,
        h = -1
      for (let row = 0; row < 6; row++)
        for (let j = 0; j < 9; j++) {
          const button = document.createElement('button')
          button.setAttribute('aria-label', '从左第 ' + (j + 1) + ' 列，桥面以上 ' + (6 - row) + ' 格')
          button.onclick = () => {
            a = j
            h = 6 - row
            chart
              .querySelector('.cables')!
              .setAttribute('d', 'M75 180 L' + (15 + 30 * a) + ' ' + (180 - 30 * h) + ' L195 180')
            chart.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
          }
          chart.append(button)
        }
      const line = document.createElement('div')
      line.className = 'bridge-sub'
      line.textContent = '另一座三角桥的两边长 ' + bars.join(' 米和 ') + ' 米。第三边取整米，能选的范围是多少？'
      el.append(line)
      const left = numberField(el, '最短', '米'),
        right = numberField(el, '最长', '米')
      return () =>
        h !== height
          ? '从桥面向上数竖直的小格，斜着的钢索不是高。'
          : a !== x
            ? '高度够啦！再看看顶点该对准桥面上的哪个位置。'
            : left() !== min
              ? '第三边要比另外两边的差更长。'
              : right() === max || '三条钢索拉直成一条线，桥就撑不起来了。'
    },
  }
}
