// Run after npm run build. Play all eight islands through the standalone UI in a
// fresh browser profile. Only the assertions read the game's persisted state.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { cards, routes, stages, required } from '../src/daily/route.ts'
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
    viewport: { width: 320, height: 690 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(8000)
  const atlas = page.locator('#atlas')
  const cmd = (name, scope = '') => atlas.locator(scope + '[data-dy="' + name + '"]').click()
  const open = async () => {
    await page.locator('#island [data-do=journal]').tap()
    await atlas.locator('[data-do=daily]').tap()
  }
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure)
  const row = (i) => atlas.locator('.dy-row[data-dy="task:' + i + '"]')
  const visit = async (i, v) => {
    const id = cards[i].id
    const body = atlas.locator('#daily-body')
    const tag = id + '/' + v
    assert.equal(await body.getAttribute('data-question'), id, tag)
    assert.equal(await body.getAttribute('data-version'), String(v), tag)
    const solve = geometry.has(id) ? solveGeometry : story.has(id) ? solveStory : solveNumbers
    try {
      await solve(page, id, v)
      await cmd('send')
      const result = await atlas.evaluate((panel) => ({
        success: !panel.querySelector('#dy-result').hidden,
        feedback: panel.querySelector('#dy-feedback').textContent,
        explanation: panel.querySelector('.dy-why').textContent,
        steps: panel.querySelectorAll('.dy-explain li').length,
        overflow: panel.scrollWidth - panel.clientWidth,
      }))
      assert.ok(result.success, tag + ' ' + result.feedback)
      assert.ok(result.explanation && result.steps >= 2, tag + ' missing method')
      assert.ok(result.overflow <= 2, tag + ' viewport overflows by ' + result.overflow)
      if (v === 0) {
        await cmd('other')
        assert.ok((await atlas.locator('.dy-explain p').innerText()).trim(), tag + ' alternate method')
      }
      const { bag, daily } = await save()
      const mark = daily.marks[i]
      assert.ok(mark.won, tag)
      assert.equal(mark.solo, [0, 1, 3][v], tag + ' independent versions')
      assert.equal(mark.retry, i === 0 && v === 0, tag + ' retry')
      return bag
    } catch (error) {
      throw new Error('Daily round ' + tag + ' failed: ' + error.message, { cause: error })
    }
  }

  assert.equal(cards.length, 32)
  assert.equal(required, 31)
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  await open()
  assert.equal(await atlas.locator('.dy-islands button').count(), 8)
  await cmd('book', '.dy-toolbar ')
  assert.equal(await atlas.locator('.dy-row').count(), 32)
  await cmd('home')
  const expected = [...(await save()).bag]
  const stamps = atlas.locator('.dy-stamps .dy-ink')
  for (const [i, card] of cards.entries()) {
    if (!card.step) await cmd('island:' + card.island, '.dy-islands ')
    if (card.optional) {
      assert.equal((await save()).daily.marks[i].won, false)
      assert.match(await atlas.locator('.dy-toolbar').innerText(), /31\s*\/\s*31/)
      await cmd('album', '.dy-toolbar ')
      assert.equal(await stamps.count(), 8, 'the bonus must not block any stamp')
      await cmd('home')
    }
    await row(i).click()
    if (i === 0) {
      await cmd('send')
      assert.equal((await save()).daily.marks[i].misses, 1)
      await cmd('hint')
      await cmd('draw')
      assert.ok(await atlas.locator('#dy-pad svg').isVisible())
      await cmd('draw')
      await cmd('solve')
      const first = await atlas.locator('.dy-explain').innerText()
      await cmd('other')
      assert.notEqual(await atlas.locator('.dy-explain').innerText(), first)
      await cmd('hide')
    }
    if (card.optional) expected[2] += 2
    else expected[i % 2]++
    const stamp = stages(card.island).at(-1) === i
    if (stamp) expected[2] += 3
    for (const v of [0, 1, 2]) {
      if (v > 0) await cmd('practice:' + i, '#dy-result ')
      const bag = await visit(i, v)
      assert.deepEqual(bag, expected, card.id + ' unexpected or duplicated reward')
      if (v === 0 && stamp)
        assert.ok((await atlas.locator('.dy-success').innerText()).includes(routes[card.island].stamp))
    }
    await atlas.locator('[data-do=post]').click()
    assert.ok((await row(i).innerText()).includes('已掌握'))
    if (stamp) console.log('PASS island', card.island + 1, routes[card.island].name, 'stamp and mastery')
  }
  const final = await save()
  await page.reload()
  await open()
  const reloaded = await save()
  assert.deepEqual(reloaded.daily.marks, final.daily.marks, 'lost answers after reload')
  assert.deepEqual(reloaded.bag, expected)
  await cmd('album', '.dy-toolbar ')
  assert.equal(await stamps.count(), 8)
  assert.match(await atlas.locator('.dy-tip').innerText(), /多了一颗加分星/)
  await cmd('home')
  await cmd('book', '.dy-toolbar ')
  assert.match(await atlas.locator('.dy-guide').innerText(), /31\s*\/\s*31/)
  assert.equal(await atlas.locator('.dy-row .dy-state').filter({ hasText: '已掌握' }).count(), 32)
  await cmd('review')
  assert.equal(await atlas.locator('.dy-row').count(), 0)
  assert.deepEqual(errors, [])
  console.log('PASS all 32 paper tasks and 64 transfers, optional bonus, one-time rewards, saved mastery')
} finally {
  await browser.close()
}
