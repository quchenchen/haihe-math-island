import test from 'node:test'
import assert from 'node:assert/strict'
import { geometry } from '../src/harbor/geometry.ts'

// Exercise the same mounted controls as the browser, including multiple buttons with identical text.
class NodeStub {
  children: NodeStub[] = []
  attrs: Record<string, string> = {}
  innerHTML = ''
  textContent = ''
  value = ''
  onclick?: () => void
  onpointerdown?: (e: object) => void
  setAttribute(k: string, v: string) {
    this.attrs[k] = v
  }
  append(el: NodeStub) {
    this.children.push(el)
  }
  querySelector(selector: string) {
    assert.equal(selector, 'input')
    return this
  }
  getScreenCTM() {
    return {
      inverse() {
        return {}
      },
    }
  }
  setPointerCapture() {}
  all(): NodeStub[] {
    return [this, ...this.children.flatMap((n) => n.all())]
  }
}
const fakeDOM = {
  document: { createElement: () => new NodeStub(), createElementNS: () => new NodeStub() },
  DOMPoint: class {
    x: number
    y: number
    constructor(x: number, y: number) {
      this.x = x
      this.y = y
    }
    matrixTransform() {
      return this
    }
  },
}
const originals = Object.keys(fakeDOM).map((k) => Object.getOwnPropertyDescriptor(globalThis, k))
test.before(() =>
  Object.entries(fakeDOM).forEach(([k, v]) => Object.defineProperty(globalThis, k, { configurable: true, value: v })),
)
test.after(() =>
  Object.keys(fakeDOM).forEach((k, i) => {
    if (originals[i]) Object.defineProperty(globalThis, k, originals[i]!)
    else Reflect.deleteProperty(globalThis, k)
  }),
)

function run(group: number, stage: number, seed = 1) {
  const job = geometry(group, stage, seed)
  const parent = new NodeStub()
  const check = job.mount(parent as unknown as HTMLElement)
  const nodes = parent.all()
  const fields = nodes.filter((n) => n.innerHTML.includes('<input'))
  const click = (key: string, which = 0) => {
    const el = nodes.filter(
      (n) =>
        n.onclick &&
        (n.textContent === key ||
          n.innerHTML === key ||
          n.attrs['aria-label'] === key ||
          n.innerHTML.endsWith('</svg>' + key)),
    )[which]
    assert.ok(el?.onclick, job.title + ' ' + key)
    el.onclick()
  }
  const enter = (...args: number[]) => {
    assert.equal(fields.length, args.length)
    args.forEach((v, i) => (fields[i].value = String(v)))
  }
  const tap = (x: number, y: number) => {
    const el = nodes.find((n) => n.onpointerdown)
    assert.ok(el?.onpointerdown)
    el.onpointerdown({ isPrimary: true, button: 0, clientX: x, clientY: y, pointerId: 1 })
  }
  return { job, check, click, enter, tap, markup: () => nodes.map((n) => n.textContent + n.innerHTML).join('') }
}

test('all harbor geometry skills have two playable stages, two hints and varying blueprints', () => {
  const titles = new Set()
  for (let g = 0; g < 11; g++)
    for (let s = 0; s < 2; s++) {
      let prev = ''
      for (const seed of [...Array.from({ length: 15 }, (_, i) => i + 1), 999999, 2147483647]) {
        const t = run(g, s, seed)
        const j = t.job
        assert.ok(j.prompt && j.why && j.hints[0] && j.hints[1])
        titles.add(j.title)
        assert.equal(typeof t.check(), 'string', j.title)
        assert.doesNotMatch(t.markup(), /NaN|undefined|Infinity/)
        assert.equal(j.why, geometry(g, s, seed).why)
        if (seed < 16) assert.notEqual(j.prompt + t.markup(), prev, j.title)
        prev = j.prompt + t.markup()
      }
    }
  assert.equal(titles.size, 22)
})

test('each harbor geometry scene can be completed, including both mirrored right trapezoids', () => {
  const solve = (g: number, s: number, actions: (string | [string, number])[] = [], numbers: number[] = []) => {
    const t = run(g, s)
    for (const action of actions) {
      if (typeof action === 'string') t.click(action)
      else t.click(...action)
    }
    t.enter(...numbers)
    assert.equal(t.check(), true, t.job.title)
    assert.equal(t.check(), true)
    return t
  }
  solve(0, 0, ['锐角', ['直角', 1]])
  solve(0, 1, ['钝角'], [125])
  const beam = solve(1, 0, ['射线 1', '射线 4'], [6])
  assert.match(beam.markup(), /<path/)
  solve(1, 1, [], [5, 15])
  solve(2, 0, Array(5).fill('左移 1°'))
  solve(2, 1, Array(3).fill('右移 10°'))
  solve(3, 0, ['外圈'], [65])
  solve(3, 1, [], [75])
  solve(4, 0, ['甲 30°', '乙 45°', '并排相加'])
  solve(4, 1, ['甲 60°', '乙 45°', '并排相加'])
  solve(5, 0, ['b ∥ c', 'b ⊥ a'])
  solve(5, 1, ['a', ['c', 1]])
  solve(6, 0, ['向上'])
  solve(6, 1, ['向右', '向右', '向下', '向下'])
  solve(7, 0, ['向右', '向右', '向右', '向右', '向下', '向下'])
  solve(7, 1, [...Array(6).fill('向左'), ...Array(3).fill('向上')])
  solve(8, 0, [], [10, 60])
  solve(8, 1, [], [12, 115])
  solve(9, 0, ['直角梯形', '腰'])
  solve(9, 1, ['上边右移', '高'])
  for (const steps of [['上边左移'], Array(3).fill('上边右移')]) {
    const t = run(9, 1, 2)
    t.click('腰')
    assert.notEqual(t.check(), true)
    steps.forEach((k) => t.click(k))
    assert.equal(t.check(), true)
  }
  const square = solve(10, 0, ['平行四边形', '正方形', '长方形'])
  square.click('梯形')
  assert.notEqual(square.check(), true)
  solve(10, 1, ['甲', '丙', '丁'])
})

test('touch drafting accepts every perpendicular foot and both rectangle orientations, excluding degenerate lines', () => {
  for (let stage = 0; stage < 2; stage++)
    for (let seed = 1; seed <= 12; seed++) {
      const d = run(6, stage, seed),
        g = run(7, stage, seed)
      // Recover the shoreline and the two fixed pins from the rendered blueprint.
      const coast = d
        .markup()
        .match(/<line x1="(\d+)" y1="(\d+)" x2="(\d+)" y2="(\d+)" stroke="#185076" stroke-width="5"/)!
        .slice(1)
        .map(Number)
      const [x1, y1, x2, y2] = coast
      const pin = (markup: string) =>
        markup
          .match(/<circle cx="(\d+)" cy="(\d+)" r="7"/)!
          .slice(1)
          .map(Number)
      const [px, py] = pin(d.markup()),
        [gx, gy] = pin(g.markup())
      const [raw, h] = g.job.prompt.match(/\d+/g)!.map(Number)
      const w = stage ? raw / 2 - h : raw
      let validP = 0,
        validG = 0
      for (let x = 25; x <= 315; x += 29)
        for (let y = 17; y <= 191; y += 29) {
          d.tap(x, y)
          g.tap(x, y)
          const onLine = (x - x1) * (y2 - y1) === (y - y1) * (x2 - x1)
          const right = (x !== px || y !== py) && (x - px) * (x2 - x1) + (y - py) * (y2 - y1) === 0
          const horizontal = Math.abs(x - gx) / 29,
            vertical = Math.abs(y - gy) / 29
          assert.equal(d.check() === true, right && (!stage || onLine))
          assert.equal(
            g.check() === true,
            (horizontal === w && vertical === h) || (horizontal === h && vertical === w),
          )
          if (d.check() === true) validP++
          if (g.check() === true) validG++
        }
      assert.ok(stage ? validP === 1 : validP >= 2)
      assert.equal(validG, 2)
    }
})

test('all pairs of set-square corners are checked, including both equivalent 15-degree settings', () => {
  for (let s = 0; s < 2; s++)
    for (let seed = 1; seed <= 6; seed++) {
      const t = run(4, s, seed)
      const n = Number(t.job.prompt.match(/(\d+)°/)![1])
      const target = s ? 180 - n : n
      let solutions = 0
      for (const a of [30, 60, 90])
        for (const b of [45, 90])
          for (const op of ['并排相加', '大角减小角']) {
            t.click('甲 ' + a + '°')
            t.click('乙 ' + b + '°')
            t.click(op)
            const angle = op === '并排相加' ? a + b : Math.abs(a - b)
            assert.equal(t.check() === true, angle === target)
            if (t.check() === true) solutions++
          }
      assert.equal(solutions, target === 15 ? 2 : 1)
    }
})
