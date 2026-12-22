// Exercise the actual offline WebGL edition with a fresh, throwaway profile.
// No save injection: progress, travel, and the first companion are earned through the UI.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { routes, cards } from '../src/daily/route.ts'
import { landmarkZ, nearestSite, sites, skyWalk } from '../src/daily/sky-map.ts'
import { solveNumbers } from './daily-numbers-solve.mjs'

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args:
    process.platform === 'darwin'
      ? ['--enable-gpu', '--enable-unsafe-swiftshader']
      : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 690 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(30000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push('Offline build requested ' + req.url())
  })
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure)
  const nav = page.locator('#dy-nav')
  const atlas = page.locator('#atlas')
  const body = atlas.locator('#daily-body')
  const wardrobe = atlas.locator('.dw-wrap')
  const plane = wardrobe.locator('[data-buddy="1"]')
  const daily = page.locator('#island [data-do=daily]')
  const tap = async (name) =>
    page
      .locator('#island [data-do="' + name + '"]:visible')
      .first()
      .tap()
  const close = async () => {
    await atlas.locator('.atlas-title [data-do=close]').tap()
    await atlas.waitFor({ state: 'hidden' })
  }
  async function webgl() {
    await page.locator('#walk').waitFor()
    assert.ok(
      await page.locator('#walk').evaluate((canvas) => {
        const gl = canvas.getContext('webgl2')
        return gl && !gl.isContextLost() && gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0
      }),
      'This test requires a live WebGL2 renderer',
    )
  }
  async function checkLayout(label) {
    const failures = await page.evaluate(() => {
      const nodes = Array.from(
        document.querySelectorAll(
          '#dy-nav button, #dy-place, #dy-flight button, #island [data-do=postmap], #island [data-do=buddies], #joystick, #island [data-do=jump], #island .sky-bar button',
        ),
      ).filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
      const results = []
      const label = (el) => el.id || el.dataset.do || el.textContent.trim()
      for (const [i, el] of nodes.entries()) {
        const a = el.getBoundingClientRect()
        if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1)
          results.push(label(el) + ' outside viewport')
        for (const other of nodes.slice(i + 1)) {
          if (el.contains(other) || other.contains(el)) continue
          const b = other.getBoundingClientRect()
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
          const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
          if (w > 2 && h > 2)
            results.push(label(el) + ' overlaps ' + label(other) + ' by ' + Math.round(w) + '×' + Math.round(h))
        }
      }
      return results
    })
    assert.deepEqual(failures, [], label + ' layout: ' + failures.join(', '))
  }
  async function at(island) {
    await nav.waitFor()
    const title = routes[island].name
    await page.locator('#dy-place').filter({ hasText: title }).waitFor()
    const [x, z] = (await save()).position
    assert.equal(nearestSite(x, z), island, 'wrong saved island for ' + title)
    assert(skyWalk(x, z, 0.29), 'spawn inside obstacle at ' + title)
    await checkLayout(title)
  }
  const openLetter = async (index) => {
    await page.locator('#dy-read').tap()
    await body.waitFor()
    assert.equal(
      await body.getAttribute('data-question'),
      cards[index].id,
      'wrong letter at ' + routes[cards[index].island].name,
    )
    assert.equal(await body.getAttribute('data-version'), '0')
  }
  const openWardrobe = async () => {
    await tap('buddies')
    await wardrobe.waitFor()
    assert.equal(await wardrobe.locator('[data-buddy]').count(), 6)
    assert(await atlas.evaluate((el) => el.scrollWidth <= el.clientWidth + 2), 'wardrobe overflow')
  }

  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  await webgl()
  await daily.tap()
  await at(0)
  await openWardrobe()
  assert.equal(await wardrobe.locator('[data-buddy]:disabled').count(), 6, 'unearned companions selectable')
  await close()

  // Visit every island, check the first mailbox there, and restore a mid-route position.
  for (let island = 0; island < routes.length; island++) {
    if (island > 0) await tap('airnext')
    await at(island)
    if (island === 3) {
      const before = (await save()).position
      await page.reload()
      await webgl()
      await at(island)
      assert.deepEqual((await save()).position, before, 'sky position changed on reload')
    }
    await openLetter(island * 4)
    await close()
  }
  await tap('airprev')
  await at(6)
  for (let island = 5; island >= 0; island--) await tap('airprev')
  await at(0)
  console.log('PASS 8 distinct WebGL islands and mailboxes, previous/next, narrow portrait layout, restored position')

  await tap('postmap')
  await atlas.locator('.dy-islands').waitFor()
  assert.equal(await atlas.locator('.dy-islands button').count(), 8)
  await atlas.locator('[data-dy=map]').tap()
  const chart = atlas.locator('.dy-chart')
  assert.equal(await chart.locator('button').count(), 8)
  assert(await atlas.evaluate((el) => el.scrollWidth <= el.clientWidth + 2), 'chart overflow')
  await chart.locator('[data-dy="fly:7"]').tap()
  await at(7)
  await tap('airnext')
  await at(0)
  console.log('PASS chart flight and wrap-around on touch')
  await openLetter(0)
  for (let v = 0; v < 3; v++) {
    if (v > 0) await atlas.locator('#dy-result [data-dy="practice:0"]').tap()
    assert.equal(await body.getAttribute('data-version'), String(v))
    await solveNumbers(page, 'f1a', v)
    await atlas.locator('[data-dy=send]').tap()
    await atlas.locator('#dy-result').waitFor()
    const d = (await save()).daily
    assert.equal(d.marks[0].solo, [0, 1, 3][v])
    assert.deepEqual(d.feathers, v === 2 ? [0] : [], 'feather awarded at the wrong stage')
  }
  assert.match(await atlas.locator('#dy-result .dy-prize').innerText(), /纸飞机/)
  await atlas.locator('#dy-result [data-dy=buddies]').tap()
  await wardrobe.waitFor()
  assert.equal(await wardrobe.locator('[data-buddy]:disabled').count(), 5)
  assert(await plane.isEnabled())
  if ((await save()).daily.buddy !== 1) await plane.tap()
  assert.equal((await save()).daily.buddy, 1)
  if (await atlas.isVisible()) await close()
  await page.reload()
  await webgl()
  await at(0)
  assert.equal((await save()).daily.buddy, 1, 'paper plane missing after reload')
  await openWardrobe()
  assert.equal(await plane.getAttribute('aria-pressed'), 'true')
  await plane.tap()
  assert.equal((await save()).daily.buddy, 0, 'take off failed')
  if (!(await atlas.isVisible())) await openWardrobe()
  await plane.tap()
  assert.equal((await save()).daily.buddy, 1, 're-equip failed')
  if (await atlas.isVisible()) await close()
  console.log('PASS original plus two independent transfers unlock one feather, equip, reload, unequip, re-equip')

  // Hit the central landmark head on. The game writes the final position on collision,
  // so wait for that event instead of relying on a particular frame rate.
  await page.setViewportSize({ width: 1360, height: 820 })
  await page.waitForFunction(() => innerWidth === 1360)
  await checkLayout('desktop')
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(
      (z) => JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure.position[1] < z,
      sites[0].z,
    )
  } finally {
    await page.keyboard.up('w')
  }
  const [x, z] = (await save()).position
  const wall = sites[0].z + landmarkZ + 2.45
  assert(Math.abs(x - sites[0].x) < 0.05 && z > wall && z < wall + 1, 'avatar crossed landmark ' + [x, z])
  await page.keyboard.press('e')
  await body.waitFor()
  assert.equal(await body.getAttribute('data-question'), cards[1].id, 'E should open the next unposted letter')
  await close()
  await tap('postmap')
  const before = await save()
  await atlas.locator('.dy-row[data-dy="task:0"]').tap()
  for (let v = 0; v < 3; v++) {
    if (v > 0) await atlas.locator('#dy-result [data-dy="practice:0"]').tap()
    await solveNumbers(page, 'f1a', v)
    await atlas.locator('[data-dy=send]').tap()
    await atlas.locator('#dy-result').waitFor()
    assert.deepEqual((await save()).bag, before.bag, 'duplicate resource reward')
    assert.deepEqual((await save()).daily.feathers, [0], 'duplicate feather reward')
  }
  await close()
  console.log('PASS desktop controls, keyboard collision, next mailbox selection, no repeated rewards')

  await page.setViewportSize({ width: 740, height: 360 })
  await page.waitForFunction(() => innerWidth === 740)
  await checkLayout('landscape')
  await nav.locator('[data-do=home]').tap()
  await nav.waitFor({ state: 'hidden' })
  await daily.waitFor()
  assert.equal(nearestSite(...(await save()).position.slice(0, 2)), -1)
  assert.equal((await save()).daily.buddy, 1)
  await webgl()
  assert.deepEqual(errors, [])
  console.log('PASS landscape controls, return to plaza with companion, no offline requests or uncaught errors')
} finally {
  await browser.close()
}
