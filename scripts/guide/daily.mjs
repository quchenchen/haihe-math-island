// Capture the PC edition using only player interactions and a temporary save.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { cards, required } from '../../src/daily/route.ts'
import { solveGeometry } from '../../tests/daily-geometry-solve.mjs'
import { solveNumbers } from '../../tests/daily-numbers-solve.mjs'
import { solveStory } from '../../tests/daily-story-solve.mjs'
const out = 'docs/images/daily'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(16000)
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  const atlas = page.locator('#atlas')
  const cmd = (name) =>
    atlas
      .locator('[data-dy="' + name + '"]')
      .first()
      .click()
  const travel = (name) =>
    page
      .locator('#island [data-do="' + name + '"]')
      .first()
      .click()
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    await page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 90 })
    console.log('PC', name)
  }
  await travel('daily')
  await page.locator('#dy-tag').waitFor()
  assert(await page.locator('#walk').evaluate((canvas) => !!canvas.getContext('webgl2')))
  await shot('rocket')
  await travel('postmap')
  await shot('route')
  await cmd('map')
  await shot('map')
  await cmd('fly:0')
  await page.locator('#dy-read').click()
  const geometry = new Set('f2 f6 f9 f10 c3 c4 c6 d1 d2'.split(' '))
  const story = new Set('f4 f5 f7 w1 w2 w3 w4a w4b extra'.split(' '))
  for (const [i, { id }] of cards.entries()) {
    if (i) await cmd('continue:' + i)
    const question = atlas.locator('#daily-body')
    assert.equal(await question.getAttribute('data-question'), id)
    if (id === 'd1') await shot('angle')
    if (id === 'w4b') await shot('discount')
    const solve = geometry.has(id) ? solveGeometry : story.has(id) ? solveStory : solveNumbers
    await solve(page, id, 0)
    await cmd('send')
    if (!(await atlas.locator('#dy-result').isVisible())) {
      throw Error(id + ' ' + (await atlas.locator('#dy-feedback').innerText()) + ' ' + errors.join(' '))
    }
    if (i === 0) {
      for (const v of [1, 2]) {
        await cmd('practice:0')
        await solve(page, id, v)
        await cmd('send')
        await atlas.locator('#dy-result').waitFor()
      }
      await cmd('buddies')
      await atlas.locator('[data-buddy="1"]').click()
      await shot('buddies')
      await atlas.locator('.atlas-title [data-do=post]').click()
    }
    if (i === 3) await shot('next')
    if (i === required - 1) {
      await cmd('finish')
      await shot('trophy')
    }
  }
  await cmd('finish')
  await shot('gold')
  await cmd('album')
  await shot('album')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
