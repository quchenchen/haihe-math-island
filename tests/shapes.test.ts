import assert from 'node:assert/strict'
import test from 'node:test'
import { light, lightGroups, angleName, combineAngles, clockAngle } from '../src/jobs/light.ts'
import { farm, farmGroups, parallel, perpendicular, parallelPairs, squareCut } from '../src/jobs/farm.ts'
import type { Job, Maker } from '../src/jobs/types.ts'

// A tiny DOM stand-in exercises the same mount/check closures as the app,
// without a browser installation or any server or file system access.
class ElementStub {
  children: ElementStub[] = []
  attrs: Record<string, string> = {}
  style = { setProperty() {} }
  innerHTML = ''
  textContent = ''
  value = ''
  onclick?: () => void
  type = ''
  setAttribute(k: string, v: string) {
    this.attrs[k] = v
  }
  append(el: ElementStub) {
    this.children.push(el)
  }
  querySelector(s: string) {
    assert.equal(s, 'input')
    return this
  }
  all(): ElementStub[] {
    return [this, ...this.children.flatMap((el) => el.all())]
  }
}
const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
test.before(() =>
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => new ElementStub(),
      createElementNS: () => new ElementStub(),
    },
  }),
)
test.after(() => {
  if (original) Object.defineProperty(globalThis, 'document', original)
  else Reflect.deleteProperty(globalThis, 'document')
})

function mount(job: Job) {
  const host = new ElementStub()
  const check = job.mount(host as unknown as HTMLElement)
  const fields = host.all().filter((n) => n.innerHTML.includes('<input'))
  const click = (label: string, repeat = 1) => {
    const btn = host
      .all()
      .find((n) => n.onclick && [n.innerHTML, n.textContent, n.attrs['aria-label']].includes(label))
    assert.ok(btn?.onclick, `${job.title} missing button ${label}`)
    for (let k = 0; k < repeat; k++) btn.onclick()
  }
  const enter = (...answers: number[]) => {
    assert.equal(fields.length, answers.length)
    fields.forEach((n, i) => {
      n.value = String(answers[i])
    })
  }
  return { check, host, click, enter }
}
test('angle boundaries distinguish straight and full turns and the smaller clock angle', () => {
  assert.deepEqual([0, 1, 89, 90, 91, 179, 180, 181, 359, 360].map(angleName), [
    '',
    '锐角',
    '锐角',
    '直角',
    '钝角',
    '钝角',
    '平角',
    '',
    '',
    '周角',
  ])
  assert.deepEqual(
    Array.from({ length: 12 }, (_, i) => clockAngle(i)),
    [0, 30, 60, 90, 120, 150, 180, 150, 120, 90, 60, 30],
  )
  const angles = new Set<number>()
  for (const a of [30, 60, 90])
    for (const b of [45, 90]) for (const sub of [true, false]) angles.add(combineAngles(a, b, sub))
  for (const target of [15, 75, 105, 120, 135, 150]) assert.ok(angles.has(target))
  assert.equal(combineAngles(30, 45, true), 15)
  assert.equal(combineAngles(60, 45, true), 15)
})
test('vertical and oblique lines, quadrilateral families and both square cuts', () => {
  assert.equal(perpendicular([0, 0], [0, 2]), false)
  assert.equal(parallel([0, 0], [1, 1]), false)
  assert.equal(perpendicular([2, 1], [-1, 2]), true)
  assert.equal(perpendicular([2, 1], [1, -2]), true)
  assert.equal(perpendicular([2, 1], [1, 2]), false)
  assert.equal(parallel([0, 1], [0, -3]), true)
  assert.equal(
    parallelPairs([
      [0, 0],
      [3, 0],
      [3, 3],
      [0, 3],
    ]),
    2,
  )
  assert.equal(
    parallelPairs([
      [0, 0],
      [3, 0],
      [4, 3],
      [1, 3],
    ]),
    2,
  )
  assert.equal(
    parallelPairs([
      [0, 0],
      [3, 0],
      [4, 3],
      [0, 3],
    ]),
    1,
  )
  assert.equal(
    parallelPairs([
      [0, 0],
      [3, 0],
      [4, 3],
      [0, 2],
    ]),
    0,
  )
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((d) => squareCut(5, 2, d)),
    [false, false, true, true, false, false],
  )
})

test('all 27 jobs reject blank boards, replay deterministically and vary with the seed', () => {
  assert.equal(lightGroups.length, 5)
  assert.equal(farmGroups.length, 4)
  const titles = new Set<string>()
  for (const [make, size] of [
    [light, 5],
    [farm, 4],
  ] as const)
    for (let g = 0; g < size; g++)
      for (let s = 0; s < 3; s++) {
        const variants = new Set<string>()
        let previous = ''
        for (const seed of [...Array.from({ length: 40 }, (_, i) => i + 1), 721, 507784374, 2147483647]) {
          const job = make(g, s, seed)
          assert.equal(job.why, make(g, s, seed).why)
          assert.ok(job.prompt && job.hints[0] && job.hints[1] && job.why)
          titles.add(job.title)
          const { check, host } = mount(job)
          assert.equal(typeof check(), 'string', job.title)
          const picture = host
            .all()
            .map((n) => n.innerHTML)
            .join('')
          assert.doesNotMatch(picture, /NaN|Infinity|undefined/)
          if (seed <= 40) assert.notEqual(job.prompt + picture, previous, job.title + ' duplicated seed ' + seed)
          previous = job.prompt + picture
          variants.add(previous)
        }
        assert.ok(variants.size > 1, make(g, s, 1).title)
      }
  assert.equal(titles.size, 27)
})

type Action = string | [string, number]
function solved(make: Maker, group: number, stage: number, actions: Action[] = [], values: number[] = []) {
  const job = make(group, stage, 1)
  const task = mount(job)
  for (const op of actions) {
    if (typeof op === 'string') task.click(op)
    else task.click(op[0], op[1])
  }
  if (values.length) {
    task.enter(...values.map(() => -1))
    assert.equal(typeof task.check(), 'string', job.title)
  }
  task.enter(...values)
  assert.equal(task.check(), true, job.title)
  assert.equal(task.check(), true, 'A repeated check must not change the state')
  return task
}
test('all fifteen bridge lamp controls accept correct work, including reverse scales and crossing 12', () => {
  solved(light, 0, 0, ['锐角'])
  solved(light, 0, 1, ['一样大'])
  solved(light, 0, 2, ['钝角'], [144])
  solved(light, 1, 0, ['内圈'], [105])
  const reversed = solved(light, 1, 1, ['外圈'], [65])
  reversed.click('内圈')
  assert.notEqual(reversed.check(), true)
  solved(light, 1, 2, [], [75])
  solved(light, 2, 0, [['左移 1°', 5]])
  solved(light, 2, 1, [['右移 10°', 3]])
  solved(light, 2, 2, [['右移 10°', 6], '右移 1°'])
  solved(light, 3, 0, [], [180])
  solved(light, 3, 1, [['进 5 分', 5]], [150])
  solved(light, 3, 2, [['进 5 分', 6]], [30])
  solved(light, 4, 0, ['甲尺 90°', '乙尺 45°', '相加'])
  solved(light, 4, 1, [], [69])
  solved(light, 4, 2, [], [69, 138])
})
test('all twelve field controls accept valid work, including equivalent cuts on opposite sides', () => {
  solved(farm, 0, 0, [['逆转 15°', 4]])
  solved(farm, 0, 1, ['延长两条路', '垂直'])
  solved(farm, 0, 2, ['乙', '丁'])
  solved(farm, 1, 0, [['左移一格', 4]], [5])
  solved(farm, 1, 1, ['沿渠向左'])
  solved(farm, 1, 2, ['向左', '向上', '向上'])
  solved(farm, 1, 2, [['向左', 3], '向下', '向下'])
  solved(farm, 2, 0, ['菜地乙', '菜地丙', '菜地丁', '菜地戊'])
  solved(farm, 2, 1, [['上底缩短', 3]])
  solved(farm, 2, 2, [['向右一格', 4]], [4])
  solved(farm, 3, 0, [['向右转 90°', 2]], [12])
  solved(farm, 3, 1, ['下中'])
  solved(farm, 3, 1, ['上中'])
  solved(farm, 3, 2, ['分界线向右'], [10])
  solved(farm, 3, 2, [['分界线向右', 2]], [10])
})
