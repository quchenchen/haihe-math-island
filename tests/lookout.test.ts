import assert from 'node:assert/strict'
import test from 'node:test'
import { lookout, lookoutCount, lookoutStacks, projectLookout, turnLookout } from '../src/jobs/lookout.ts'

const pixels = (board: boolean[]) => board.map(Number).join('')

test('front and left are upright. The front row is on the right in the left view and below in the top view', () => {
  assert.deepEqual(projectLookout([0, 0, 0, 0, 0, 0, 1, 0, 0]).map(pixels), ['000000100', '000000001', '000000100'])
  assert.deepEqual(projectLookout([0, 0, 3, 0, 0, 0, 0, 0, 0]).map(pixels), ['001001001', '100100100', '001000000'])
  assert.deepEqual(projectLookout(lookoutStacks(1)).map(pixels), ['000100111', '000001111', '001111100'])
  // Multiple stacks in a line of sight collapse to the highest one.
  assert.deepEqual(projectLookout([0, 0, 2, 0, 3, 1, 1, 0, 0]).map(pixels), ['010011111', '010110111', '001011100'])
})

test('a left turn moves the back-left stack to the front-left and preserves all stack heights', () => {
  const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  assert.deepEqual(turnLookout(indices, 1), [2, 5, 8, 1, 4, 7, 0, 3, 6])
  assert.deepEqual(turnLookout(indices, -1), [6, 3, 0, 7, 4, 1, 8, 5, 2])
  assert.deepEqual(turnLookout(indices, 4), indices)
  assert.deepEqual(turnLookout(turnLookout(indices, 1), -1), indices)
})

test('every tower has connected stacks, three distinct views and an unobstructed angle for each base square', () => {
  const keys = new Set<string>()
  for (let seed = 1; seed <= lookoutCount; seed++) {
    const h = lookoutStacks(seed)
    assert.deepEqual(h, lookoutStacks(seed + lookoutCount))
    assert.equal(h.length, 9)
    assert.ok(h.every((n) => Number.isInteger(n) && n >= 0 && n <= 3))
    const x = (i: number) => i % 3,
      z = (i: number) => Math.floor(i / 3)
    const connected = new Set([h.findIndex(Boolean)])
    for (const i of connected) {
      h.forEach((n, j) => {
        if (n > 0 && Math.abs(x(i) - x(j)) + Math.abs(z(i) - z(j)) === 1) connected.add(j)
      })
    }
    assert.equal(connected.size, h.filter(Boolean).length)
    // Among the four corners, one near quadrant has no taller stack.
    // Even the empty squares can therefore be inspected by turning.
    const corners = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]
    h.forEach((height, i) =>
      assert.ok(
        corners.some(([dx, dz]) =>
          h.every((other, j) => other <= height || (x(j) - x(i)) * dx < 0 || (z(j) - z(i)) * dz < 0),
        ),
        'Hidden cell ' + i + ' in seed ' + seed,
      ),
    )
    const [front, left, top] = projectLookout(h)
    assert.equal(new Set([front, left, top].map(pixels)).size, 3)
    keys.add([front, left, top].map(pixels).join('/'))
    for (let i = 0; i < 9; i++) {
      assert.equal(top[i], h[i] > 0)
      assert.equal(front[i], Math.max(h[x(i)], h[x(i) + 3], h[x(i) + 6]) >= 3 - z(i))
      assert.equal(left[i], Math.max(...h.slice(x(i) * 3, x(i) * 3 + 3)) >= 3 - z(i))
    }
  }
  assert.equal(keys.size, lookoutCount)
  assert.ok(keys.size >= 24)
})

class ElementStub {
  children: ElementStub[] = []
  attrs: Record<string, string> = {}
  innerHTML = ''
  onclick?: () => void
  append(...nodes: ElementStub[]) {
    this.children.push(...nodes)
  }
  setAttribute(k: string, v: string) {
    this.attrs[k] = v
  }
}
test('marking uses the fixed labels for all four orientations and requires all 27 cells to match', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else Reflect.deleteProperty(globalThis, 'document')
  })
  const create = () => new ElementStub()
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: create, createElementNS: create },
  })
  for (let seed = 1; seed <= lookoutCount; seed++) {
    const host = create()
    const job = lookout(seed)
    const check = job.mount(host as unknown as HTMLElement)
    const [scene, bar, views] = host.children[0].children
    const targets = projectLookout(lookoutStacks(seed))
    const tiles = views.children.flatMap((v) => v.children[1].children)
    assert.equal(tiles.length, 27)
    assert.match(String(check()), /正面/)
    const start = scene.innerHTML
    targets.forEach((answer, v) => {
      assert.notEqual(check(), true)
      answer.forEach((lit, i) => {
        if (lit) tiles[v * 9 + i].onclick!()
      })
    })
    for (const where of ['右下', '右上', '左上', '左下']) {
      assert.equal(check(), true)
      assert.ok(scene.attrs['aria-label'].includes('正面在' + where))
      assert.doesNotMatch(scene.innerHTML, /NaN|undefined|Infinity/)
      const topSquares = scene.innerHTML.match(/fill="#ffd470"/g)
      assert.equal(topSquares?.length, targets[2].filter(Boolean).length)
      for (const side of ['正面', '左面', '后面', '右面']) assert.ok(scene.innerHTML.includes('>' + side + '</text>'))
      bar.children[0].onclick!()
    }
    assert.equal(scene.innerHTML, start)
    bar.children[2].onclick!()
    assert.notEqual(scene.innerHTML, start)
    bar.children[1].onclick!()
    assert.equal(scene.innerHTML, start)
    tiles.forEach((tile, i) => {
      const prev = tile.attrs['aria-pressed']
      tile.onclick!()
      assert.notEqual(tile.attrs['aria-pressed'], prev)
      assert.ok(String(check()).includes(['正面', '左面', '上面'][Math.floor(i / 9)]))
      tile.onclick!()
      assert.equal(check(), true)
    })
    if (seed === 1) {
      // The accepted shape is asymmetric so the two common mirror errors are distinguishable.
      for (const i of [12, 14]) tiles[i].onclick!()
      assert.match(String(check()), /画反/)
      for (const i of [12, 14, 18, 20, 24, 26]) tiles[i].onclick!()
      assert.match(String(check()), /颠倒/)
    }
  }
})
