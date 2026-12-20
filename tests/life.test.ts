import { test } from 'node:test'
import { deepEqual, equal, match, ok } from 'node:assert/strict'
import { shop, shopGroups } from '../src/jobs/shop.ts'
import { port, portGroups } from '../src/jobs/port.ts'
import type { Job } from '../src/jobs/types.ts'

test('两地九组共 27 项任务，复习换数，同一随机种子可以重放', () => {
  equal(shopGroups.length, 5)
  equal(portGroups.length, 4)
  const titles = new Set<string>()
  for (const [maker, groups] of [
    [shop, shopGroups],
    [port, portGroups],
  ] as const) {
    groups.forEach((_, g) => {
      for (let s = 0; s < 3; s++) {
        const variants = new Set<string>()
        for (let seed = 1; seed <= 50; seed++) {
          const j = maker(g, s, seed),
            again = maker(g, s, seed)
          const next = maker(g, s, seed + 1)
          ok(j.why !== next.why, j.title + ' 连续复习不能重复原题')
          titles.add(j.title)
          variants.add(j.why)
          equal(j.prompt, again.prompt)
          deepEqual(j.hints, again.hints)
          equal(j.why, again.why)
          equal(new Set(j.hints).size, 2)
          for (const line of [j.title, j.prompt, ...j.hints, j.why]) {
            ok(line.length > 0)
            ok(!/NaN|undefined|Infinity/.test(line))
          }
        }
        ok(variants.size >= 2, groups[g])
      }
    })
  }
  equal(titles.size, 27)
})

// Exercise the actual mount/check closures without requiring a browser or local server.
class Control {
  children: Control[] = []
  props: Record<string, string> = {}
  className = ''
  value = ''
  innerHTML = ''
  textContent = ''
  disabled = false
  style = { height: '', setProperty() {} }
  classList = { add() {}, toggle() {} }
  onclick: () => void = () => {}
  setAttribute(k: string, v: string) {
    this.props[k] = v
  }
  append(...nodes: Control[]) {
    this.children.push(...nodes)
  }
  querySelector() {
    return this
  }
  click() {
    if (!this.disabled) this.onclick()
  }
  all(): Control[] {
    return [this, ...this.children.flatMap((x) => x.all())]
  }
}
function mount(j: Job) {
  const host = new Control()
  const check = j.mount(host as unknown as HTMLElement)
  const fields = host.all().filter((x) => x.className === 'task-input')
  const group = (name: string) => host.all().filter((x) => x.className === name)
  function enter(...values: number[]) {
    values.forEach((value, i) => (fields[i].value = String(value)))
  }
  function press(name: string, i: number, times = 1) {
    const button = group(name)[0].children[i]
    for (let n = 0; n < times; n++) button.click()
  }
  function byLabel(label: string, n = 1) {
    const control = host.all().find((el) => el.props['aria-label'] === label)
    ok(control, label)
    for (let i = 0; i < n; i++) control.click()
  }
  equal(typeof check(), 'string', j.title + ' 空白不得通过')
  return { check, enter, press, byLabel, group }
}
const numbers = (s: string) => s.match(/\d+/g)!.map(Number)
test('操作面板校验独立计算的答案，错了仍可保留已有操作', (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => new Control() } })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'document', old)
    else Reflect.deleteProperty(globalThis, 'document')
  })
  for (let g = 0; g < 5; g++) for (let s = 0; s < 3; s++) mount(shop(g, s, 1))
  for (let g = 0; g < 4; g++) for (let s = 0; s < 3; s++) mount(port(g, s, 1))

  const meal = mount(shop(0, 0, 1))
  meal.press('life-shelf', 0)
  meal.press('life-shelf', 2)
  equal(typeof meal.check(), 'string')
  meal.press('life-shelf', 1)
  equal(meal.check(), true)
  meal.press('life-shelf', 1)
  equal(typeof meal.check(), 'string')
  const open = mount(shop(4, 2, 1))
  const prices = open.group('life-shelf')[0].children.map((b) => numbers(b.innerHTML.split('<b>')[1])[0])
  for (let a = 0; a < 4; a++)
    for (let b = a + 1; b < 4; b++) {
      open.press('life-shelf', a)
      open.press('life-shelf', b)
      for (let i = 0; i < 2; i++) {
        open.press('task-options', i)
        open.enter(i === 0 ? prices[a] + prices[b] : Math.abs(prices[a] - prices[b]))
        equal(open.check(), true)
      }
      open.press('life-shelf', b)
      open.press('life-shelf', a)
    }

  for (let seed = 1; seed <= 24; seed++) {
    const riding = shop(2, 0, seed),
      ride = mount(riding)
    const [speed, minutes, segment] = numbers(riding.prompt)
    ride.byLabel('增加走过的段数', (speed * minutes) / segment)
    ride.enter(speed * minutes)
    equal(ride.check(), true)
    const manifest = shop(3, 2, seed),
      cargo = mount(manifest)
    const [order, first, box] = numbers(manifest.prompt),
      left = order - first * box
    cargo.enter(left, Math.floor(left / box))
    equal(typeof cargo.check(), 'string')
    cargo.enter(left, Math.ceil(left / box))
    equal(cargo.check(), true)
    const purchase = shop(4, 1, seed),
      money = mount(purchase)
    const [count, price, estimate, cap] = numbers(purchase.prompt)
    ok(price * count < cap && cap < estimate)
    money.press('task-options', 1)
    money.enter(price * count)
    equal(money.check(), true)
    const places = ['直沽', '棉三', '金茂']
    for (let s = 0; s < 3; s++) {
      const task = port(1, s, seed),
        chart = mount(task)
      const [a, b, c, step] = numbers(task.prompt)
      if (s === 0) {
        ;[a, b, c].forEach((n, i) => chart.byLabel(places[i] + '加一格', n / step))
      } else if (s === 1) {
        const heights = chart.group('life-fill').map((b) => (parseFloat(b.style.height) * 6 * step) / 100)
        const changed = heights.findIndex((n, i) => Math.abs(n - [a, b, c][i]) > 0.001)
        chart.byLabel(places[changed] + '减半格')
      } else {
        const count = (a - b) * c
        ;[a, a - b, count].forEach((n, i) => chart.byLabel(places[i] + '加半格', (2 * n) / step))
      }
      equal(chart.check(), true, task.title + ' ' + task.prompt)
    }
    const umb = port(2, 1, seed),
      move = mount(umb)
    const [a, b] = numbers(umb.prompt)
    move.byLabel('移到棉三一把', (a - b) / 2)
    equal(move.check(), true)
    move.byLabel('移到棉三一把')
    match(String(move.check()), /送回|往回/)
    const rating = mount(port(3, 1, seed))
    const unit = Number(rating.group('life-line')[1].innerHTML.replace(/<[^>]+>/g, ''))
    rating.enter(8 * unit, 3 * unit)
    rating.press('task-options', 0)
    equal(typeof rating.check(), 'string')
    rating.press('task-options', 1)
    equal(rating.check(), true)
  }
})
