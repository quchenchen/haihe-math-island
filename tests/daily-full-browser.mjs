// Follow a whole paper using only the suggested next letter. No map selection,
// calendar changes, completion flags or preloaded save are needed to finish it.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { cards, complete, required, routes } from '../src/daily/route.ts'
import { solveGeometry } from './daily-geometry-solve.mjs'
import { solveStory } from './daily-story-solve.mjs'
import { solveNumbers } from './daily-numbers-solve.mjs'

const geometry = new Set('f2 f6 f9 f10 c3 c4 c6 d1 d2'.split(' '))
const story = new Set('f4 f5 f7 w1 w2 w3 w4a w4b extra'.split(' '))
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--disable-webgl'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('Unexpected offline request ' + r.url())
  })
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure)
  const panel = page.locator('#atlas')
  const task = panel.locator('#daily-body')
  const result = panel.locator('#dy-result')
  const finish = result.locator('[data-dy=finish]')
  const next = result.locator('[data-dy^="continue:"]')
  const finale = panel.locator('#dy-finale')
  const fits = async (where) => {
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 2), where + ' overflows on mobile')
  }
  const post = async (i) => {
    const { id } = cards[i]
    const solve = geometry.has(id) ? solveGeometry : story.has(id) ? solveStory : solveNumbers
    await task.waitFor()
    assert.equal(await task.getAttribute('data-question'), id, 'wrong question at ' + (i + 1))
    assert.equal(await task.getAttribute('data-version'), '0', id + ' requires a variant')
    await solve(page, id, 0)
    await panel.locator('[data-dy=send]').tap()
    assert.ok(await result.isVisible(), id + ' failed: ' + (await panel.locator('#dy-feedback').innerText()))
    await fits('Result of ' + id)
    const progress = await save()
    assert.ok(progress.daily.marks[i].won, 'not credited ' + id)
    assert.equal(progress.daily.marks[i].solo, 0, 'original alone counted as transfer mastery')
    assert.deepEqual(
      progress.daily.run,
      Array.from({ length: i + 1 }, (_, j) => j),
      'run ledger at ' + id,
    )
    return progress
  }
  async function wholePaper(previous) {
    for (let i = 0; i < required; i++) {
      if (previous && (i === 4 || i === 11)) {
        // Relaunch between islands, and also in the middle of one.
        await page.reload()
        await page.locator('#dy-read').tap()
      } else if (i) {
        assert.equal(await next.getAttribute('data-dy'), 'continue:' + i, 'routing after ' + cards[i - 1].id)
        await next.tap()
      }
      const progress = await post(i)
      if (previous) assert.deepEqual(progress.bag, previous.bag, 'repeat reward on ' + cards[i].id)
      else assert.equal(progress.daily.marks.filter((m) => m.won).length, i + 1)
      if (i < required - 1) assert.equal(await finish.isVisible(), false, 'early finale after ' + cards[i].id)
    }
    const requiredOnly = await save()
    assert.ok(
      routes.every((_, i) => complete(requiredOnly.daily, i)),
      'bonus should not block the eighth stamp',
    )
    if (!previous) assert.equal(requiredOnly.daily.marks[required].won, false)
    if (previous) {
      await result.locator('[data-dy="continue:31"]').tap()
    } else {
      await finish.tap()
      await finale.waitFor()
      await fits('Required finale')
      assert.match(await finale.innerText(), /星邮领航员/)
      await finale.locator('[data-dy="continue:31"]').tap()
    }
    const all = await post(required)
    if (previous) assert.deepEqual(all.bag, previous.bag, 'repeat bonus reward')
    await finish.tap()
    await finale.waitFor()
    await fits('Bonus finale')
    assert.match(await finale.innerText(), /金翼领航员/)
    assert.ok(await finale.locator('[data-dy=rerun]').isVisible())
    return save()
  }

  assert.equal(required, 31)
  assert.equal(cards.length, 32)
  assert.equal(cards[required].id, 'extra')
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  await page.locator('#island [data-do=daily]').tap()
  await page.locator('#dy-read').tap()
  const first = await wholePaper()
  assert.deepEqual(first.daily.feathers, [], 'originals must not grant mastery feathers')
  console.log('PASS first paper, 31 originals across eight islands, optional bonus and full finale')
  await finale.locator('[data-dy=rerun]').tap()
  const again = await save()
  assert.deepEqual(again.daily.run, [], 'rerun must start with an empty paper')
  assert.deepEqual(again.daily.marks, first.daily.marks, 'rerun erased earlier achievements')
  assert.deepEqual(again.daily.feathers, first.daily.feathers)
  assert.equal(again.daily.buddy, first.daily.buddy)
  assert.deepEqual(again.bag, first.bag, 'rerun changed resources')
  const second = await wholePaper(first)
  assert.deepEqual(second.daily.marks, first.daily.marks)
  assert.deepEqual(second.bag, first.bag)
  await page.reload()
  await page.locator('#walk').waitFor()
  const restored = await save()
  assert.deepEqual(restored.daily, second.daily, 'daily record did not survive restart')
  assert.deepEqual(restored.bag, first.bag)
  assert.deepEqual(errors, [])
  console.log('PASS replay, prior awards preserved, no duplicate rewards or lost progress after reload')
} finally {
  await browser.close()
}
