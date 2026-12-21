// Verify the actual offline artifact against its source catalog. The browser gets
// a fresh profile, no test hooks, and the same fallback as a phone without WebGL.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { book } from '../src/methods/catalog.ts'
import { bank } from '../src/jobs/bank.ts'
import { TRIPS } from '../src/game.ts'
import { orders, schedules } from '../src/dispatch.ts'

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--disable-gpu'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(5500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('Offline network request ' + r.url())
  })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name === 'webgl2' ? null : original.call(this, name, ...args)
    }
  })
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  await page.waitForSelector('#walk')
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')))
  const mark = async (id) => (await read()).adventure.marks[id]
  const tap = (s, i = 0) => page.locator(s).nth(i).tap()
  const press = (name, root = '#atlas') => tap(root + ' [data-do="' + name + '"]')
  const world = (name) => press(name, '#island')
  const act = (name) => tap('[data-act="' + name + '"]')
  const back = () => tap('#thinking footer button')
  const reveal = () => tap('#thinking [data-think="reveal"]')
  const open = async (site, id) => {
    await world('map')
    await press('site-' + site)
    await press('task-' + id)
  }
  const checkCard = async (id, mode = 'full') => {
    const card = book[id]
    const state = await page.locator('#thinking[open]').evaluate((dialog) => {
      const el = (s) => dialog.querySelector(s)
      const box = el('.think-content')
      return {
        name: el('#thinking-name').textContent,
        steps: [...dialog.querySelectorAll('.think-step')]
          .filter((step) => step.getClientRects().length)
          .map((step) => step.querySelector('p').textContent),
        reveal: !!el('[data-think="reveal"]'),
        example: el('.think-example p').textContent,
        summary: el('.think-summary p')?.textContent,
        action: el('.think-head').textContent.includes('行动思路'),
        fits: box.scrollWidth <= box.clientWidth + 1 && dialog.scrollWidth <= dialog.clientWidth + 1,
      }
    })
    assert.equal(state.name, card.name, 'wrong card for #' + id)
    assert.equal(state.action, id >= 106)
    assert.equal(state.fits, true, 'content wider than phone in ' + card.name)
    assert.equal(state.reveal, mode === 'observe')
    assert.deepEqual(state.steps, mode === 'observe' ? [card.observe] : [card.observe, card.solve, card.check])
    assert.equal(state.example, card.example)
    if (mode === 'review') assert.ok(state.summary?.trim())
    else assert.equal(state.summary, undefined)
    return state.summary
  }
  const checkExample = async (id) => {
    await tap('#thinking .think-example summary')
    assert.equal(await page.locator('#thinking .think-example[open] p').innerText(), book[id].example)
  }

  const initial = await read()
  await world('journal')
  await press('collection')
  const sections = page.locator('#atlas .ideas-section')
  const sizes = [15, 15, 15, 15, 12, 12, 4, 6, 6, 6, 4]
  assert.deepEqual(
    await sections.evaluateAll((nodes) => nodes.map((n) => n.querySelectorAll('.idea-entry').length)),
    sizes,
  )
  assert.deepEqual(
    await page.locator('.idea-entry span').allTextContents(),
    book.map((c) => c.name),
  )
  // The handbook rows and return buttons do not animate. Hit their actual
  // touch coordinates without waiting for two extra frames on each of 220 taps.
  const bookTap = async (selector) => {
    const [x, y] = await page.locator(selector).evaluate((el) => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      const r = el.getBoundingClientRect()
      const x = r.x + r.width / 2,
        y = r.y + r.height / 2
      if (!el.contains(document.elementFromPoint(x, y))) throw Error('Covered handbook control: ' + el.textContent)
      return [x, y]
    })
    await page.touchscreen.tap(x, y)
  }
  let id = 0
  for (const [s, count] of sizes.entries()) {
    await sections.nth(s).locator('summary').tap()
    for (let j = 0; j < count; j++, id++) {
      await bookTap('#atlas [data-do="read-' + id + '"]')
      await checkCard(id)
      if (!j || id >= 106) await checkExample(id)
      await bookTap('#thinking footer button')
    }
  }
  assert.equal(id, 110)
  await press('close')
  assert.deepEqual((await read()).adventure.marks, initial.adventure.marks)
  assert.deepEqual((await read()).helped, initial.helped)
  console.log('PASS all 110 handbook entries in 11 sections and all four exploration guides')

  await open(0, 0)
  const digits = async (seq) => {
    for (const n of seq) await tap('.num-pad button', +n)
  }
  await digits('3004')
  const half = await page.locator('.num-ribbon').innerHTML()
  const before = await mark(0)
  await press('method')
  await checkCard(0, 'observe')
  await back()
  assert.deepEqual(await mark(0), before)
  assert.equal(await page.locator('.num-ribbon').innerHTML(), half)
  await press('method')
  await reveal()
  await checkCard(0)
  await checkExample(0)
  await back()
  assert.deepEqual(await mark(0), { ...before, assisted: true, retry: true })
  assert.equal(await page.locator('.num-ribbon').innerHTML(), half)
  await digits('0080')
  await press('check')
  const guided = await mark(0)
  assert.deepEqual([guided.wins, guided.solo, guided.misses, guided.retry], [1, 0, 0, true])
  assert.equal(await page.locator('#atlas .method-reflect p').innerText(), book[0].reflect)
  await press('method')
  assert.equal(await checkCard(0, 'review'), bank(0, 0, 1).why)
  await back()
  assert.deepEqual(await mark(0), guided)
  await press('close')

  // Observe only on a real drawing. The bar state must survive closing the guide.
  await open(5, 75)
  const paint = async (name, steps) => {
    for (let k = 0; k < steps; k++) await tap('[aria-label="' + name + '加一格"]')
  }
  await paint('直沽', 5)
  const bars = await page.locator('.life-graph').innerHTML()
  await press('method')
  await checkCard(75, 'observe')
  await back()
  assert.equal(await page.locator('.life-graph').innerHTML(), bars)
  await paint('棉三', 2)
  await paint('金茂', 4)
  await press('check')
  const solo = await mark(75)
  assert.deepEqual([solo.wins, solo.solo, solo.misses, solo.retry], [1, 1, 0, false])
  await press('method')
  await checkCard(75, 'review')
  await back()
  assert.deepEqual(await mark(75), solo)
  await press('close')

  await open(0, 2)
  const input = page.locator('#task-body input')
  await input.fill('30004')
  await press('check')
  await press('check')
  assert.equal((await mark(2)).misses, 1)
  assert.equal(await page.locator('.think-next').count(), 0)
  await input.fill('300040')
  await press('check')
  const twice = await mark(2)
  assert.equal(twice.misses, 2)
  await press('method', '#task-message .think-next')
  await checkCard(2)
  await back()
  assert.deepEqual(await mark(2), twice)
  assert.equal(await input.inputValue(), '300040')
  await input.fill('3000400802')
  await press('check')
  assert.equal((await mark(2)).wins, 1)
  await press('close')
  console.log('PASS guided and solo scoring, numeric and drawing state, different mistakes and free reviews')

  const marks = (await read()).adventure.marks
  await world('map')
  await press('wharf')
  await press('play-2')
  const face = (n) => tap('[data-face="' + n + '"]')
  await face(0)
  await face(2)
  await tap('[data-bake]')
  await face(1)
  const stove = await page.locator('.pan-shop').innerHTML()
  await press('method')
  await checkCard(90)
  await back()
  assert.equal(await page.locator('.pan-shop').innerHTML(), stove)
  await face(4)
  await tap('[data-bake]')
  await face(3)
  await face(5)
  await tap('[data-bake]')
  await press('check')
  assert.equal((await read()).adventure.wharf.clears[2], 1)
  await press('close')

  for (const [activity, action] of ['bag', 'builder', 'race'].entries()) {
    if (activity === 2) {
      await world('map')
      await press(action)
    } else await world(action)
    if (action==='builder') await page.locator('[data-plan="manual"]').tap()
    await press('tips-' + activity)
    await checkCard(106 + activity)
    await back()
    await press('close')
  }
  await world('ferry')
  await page.waitForSelector('#panel')
  await act('build')
  await act('ferryMethod')
  await checkCard(109)
  await back()
  await act('build')
  assert.deepEqual((await read()).adventure.marks, marks)
  console.log('PASS oven round, selected side and four in-world guides')

  const docks = ['直沽', '棉三', '金茂']
  // Use actual passenger choices, including valid alternative solutions, to
  // catch a review showing a preferred route rather than the one just played.
  const plans = [
    [2, 8, 0],
    [2, 8, 2],
    [6, 4, 0],
    [3, 0, 7],
    [3, 3, 4],
    [0, 6, 4],
  ]
  for (const [i, plan] of plans.entries()) {
    const trip = TRIPS[i]
    await page.waitForFunction((title) => document.querySelector('#title').textContent === title, trip.title)
    await act('ferryMethod')
    await checkCard(94 + i, 'observe')
    if (i === 1) {
      await reveal()
      await checkCard(94 + i)
    }
    await back()
    assert.equal((await read()).helped[i], i === 1)
    for (const [j, n] of plan.entries()) {
      if (!n) continue
      await tap('[data-dock="' + j + '"]')
      for (let k = 0; k < n; k++) await act('plus')
    }
    assert.deepEqual((await read()).plans[i], plan)
    await act('go')
    await page.waitForSelector('#popup.success[open]')
    assert.equal(await page.locator('#popup .method-reflect p').innerText(), book[94 + i].reflect)
    const sailed = await read()
    assert.equal(sailed.completed[i], true)
    assert.equal(sailed.independent[i], i !== 1)
    await act('voyageReview')
    const summary = await checkCard(94 + i, 'review')
    const remaining = trip.waiting.map((n, j) => n - plan[j])
    assert.ok(remaining.every((n) => n >= 0 && n <= trip.limit))
    for (const [j, n] of plan.entries()) assert.ok(summary.includes(docks[j] + '接 ' + n + ' 人'), summary)
    assert.ok(summary.includes(remaining.join('、') + ' 人'), summary)
    assert.ok(summary.includes(plan.join(' + ') + ' = ' + trip.seats + ' 人'), summary)
    await back()
    assert.deepEqual((await read()).independent, sailed.independent)
    if (i !== plans.length - 1) await act('next')
  }
  console.log('PASS six ferry solutions, actual passenger allocations, observation versus guided scoring')

  await act('dispatch')
  for (const [i, q] of schedules.entries()) {
    assert.equal(await page.locator('.order').innerText(), orders[q.kind])
    const shown = await page
      .locator('.pair')
      .evaluateAll((pairs) =>
        pairs.map((pair) => ['am', 'pm'].map((c) => parseFloat(pair.querySelector('.' + c).style.height) / 5)),
      )
    assert.deepEqual(
      shown,
      q.morning.map((am, j) => [am, q.afternoon[j]]),
    )
    await act('chartMethod')
    await checkCard(100 + i)
    await back()
    const totals = shown.map(([am, pm]) => (q.kind === 'rise' ? pm - am : q.kind === 'sum' ? am + pm : pm))
    const correct = totals.indexOf(Math.max(...totals))
    await tap('[data-send="' + ((correct + 1) % 3) + '"]')
    assert.equal(await page.locator('.dispatch-review .method-reflect').count(), 0)
    await tap('[data-send="' + correct + '"]')
    assert.equal(await page.locator('.pair.destination span').innerText(), docks[correct])
    assert.equal(await page.locator('.dispatch-review .method-reflect p').innerText(), book[100 + i].reflect)
    await tap('.dispatch-review [data-act=chartMethod]')
    const summary = await checkCard(100 + i, 'review')
    const lines = summary.split('\n')
    for (const [j, [am, pm]] of shown.entries()) {
      const equation =
        q.kind === 'rise'
          ? Math.max(pm, am) + ' − ' + Math.min(pm, am)
          : q.kind === 'sum'
            ? am + ' + ' + pm
            : pm / q.unit + ' × ' + q.unit
      assert.ok(lines[j].startsWith(docks[j]), summary)
      assert.ok(lines[j].includes(equation + ' = ' + Math.abs(totals[j]) + ' 人'), summary)
      if (q.kind === 'rise') assert.ok(lines[j].includes(pm < am ? '减少' : '增加'), summary)
    }
    assert.ok(lines.at(-1).startsWith(docks[correct]), summary)
    await back()
    await act(i === schedules.length - 1 ? 'close' : 'another')
  }
  assert.deepEqual((await read()).adventure.marks, marks)
  assert.deepEqual(errors, [])
  console.log('PASS six chart questions, pre-answer guidance, worked comparisons and offline assets')
} finally {
  await browser.close()
}
