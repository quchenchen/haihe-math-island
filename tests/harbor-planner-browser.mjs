import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// A real touch flow in a fresh browser profile, including a reload from the local save.
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 680 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(9000)
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (t, ...args) {
      return t === 'webgl2' ? null : original.call(this, t, ...args)
    }
  })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/')
  const click = (s) => page.locator(s).first().tap()
  const go = async (act) => click('[data-plan="' + act + '"]')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure)
  const ds = async () => (await saved()).harbor.districts
  const check = async () => {
    const overflow = await page.locator('#atlas').evaluate((d) => d.scrollWidth - d.clientWidth)
    assert.equal(overflow, 0)
  }
  const home = () => click('#island [data-do="builder"]')
  await home()
  await check()
  await go('plot-0')
  assert.equal(await page.locator('[data-plan="commit"]').isDisabled(), true)
  await go('auto')
  await go('commit')
  assert.equal((await ds()).length, 1)
  assert.equal((await ds())[0].at, 69)
  await go('plot-69')
  await check()
  await go('supply')
  // The first pier has 3 + 1 + 2 + 2 + 1 + 3 blocks, each needs one light at 16 yuan.
  const inputs = page.locator('#task-body input')
  await inputs.nth(0).fill('12')
  await inputs.nth(1).fill('192')
  await click('[data-order="check"]')
  assert.equal((await ds())[0].lit, true)
  await click('[data-order="plan"]')
  assert.match(await page.locator('[data-plan="supply"]').innerText(), /已挂灯/)
  await go('commit')
  assert.equal((await ds()).length, 2)
  await go('plot-69')
  await go('move')
  await go('plot-11')
  await go('commit')
  assert.equal((await ds())[1].at, 9)
  assert.equal((await ds())[1].lit, true)
  await go('plot-9')
  await go('replace')
  await go('kind-garden')
  await go('rotate')
  await go('commit')
  assert.equal((await ds())[1].kind, 'garden')
  assert.equal((await ds())[1].lit, undefined)
  await go('undo')
  assert.equal((await ds())[1].kind, 'pier')
  assert.equal((await ds())[1].lit, true)
  await go('plot-9')
  await go('remove')
  assert.equal((await ds()).length, 2)
  await go('commit')
  assert.equal((await ds()).length, 1)
  await go('undo')
  await go('expert')
  await go('route-2')
  await check()
  await go('manual')
  await click('[data-do="cell-9"]')
  assert.match(await page.locator('#build-msg').innerText(), /整栋/)
  await click('[data-do="cell-0"]')
  await click('[data-do="lay"]')
  assert.deepEqual((await saved()).builds[0], [0])
  await click('#atlas [data-do="builder"]')
  await go('plot-9')
  await go('replace')
  await go('kind-garden')
  await go('plot-0')
  assert.equal(await page.locator('[data-plan="commit"]').isDisabled(), true)
  await page.reload()
  await home()
  assert.equal((await ds()).length, 2)
  assert.equal((await ds())[1].lit, true)
  assert.deepEqual((await saved()).builds[0], [0])
  await check()
  assert.deepEqual(errors, [])
  console.log(
    'PASS: narrow touch, pier placement, supply, lit, replacement, demolition, undo, expert challenge, protected manual builds, restore',
  )
} finally {
  await browser?.close()
  await server.close()
}
