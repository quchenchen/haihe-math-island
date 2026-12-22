// Run after npm run build. The temporary browser profile never touches a family's real progress.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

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
    timezoneId: 'Asia/Shanghai',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(15000)
  await page.clock.install({ time: new Date('2026-12-15T10:00:00+08:00') })
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  const settings = page.locator('#island [data-do=settings]')
  const popup = page.locator('#popup')
  const gate = page.locator('#playtime')
  const manage = gate.locator('[data-time=manage]')
  const resume = gate.locator('[data-time=resume]')
  const field = (name) => gate.locator('[name="' + name + '"]')
  const submit = () => gate.locator('[type=submit]').tap()
  const limits = () => Promise.all(['daily', 'session', 'rest'].map((name) => field(name).inputValue()))
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')))
  // Fire regular metering ticks without rendering thousands of idle frames.
  async function advance(seconds) {
    for (let i = 0; i < seconds; i += 2) await page.clock.fastForward(2000)
  }

  await settings.tap()
  const original = await saved()
  await popup.locator('[data-act=playtime]').tap()
  assert.deepEqual(await limits(), ['60', '20', '10'])
  const pin = '05841862'
  await field('session').fill('1')
  await field('daily').fill('2')
  await field('rest').fill('1')
  await field('newPin').fill(pin)
  await field('confirmPin').fill(pin)
  await submit()
  await gate.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate((s) => JSON.stringify(localStorage).includes(s), pin), false)
  const download = page.waitForEvent('download')
  await popup.locator('[data-act=export]').tap()
  const path = await (await download).path()
  const backup = JSON.parse(await readFile(path, 'utf8'))
  assert.deepEqual(backup, original, 'changing limits must not add any parent settings to a progress backup')
  await popup.locator('[data-act=close]').tap()
  console.log('PASS default limits, parent setup, progress backup isolation')

  await advance(32)
  assert.equal(await gate.isVisible(), false)
  await page.reload()
  await settings.tap()
  await popup.locator('#file').setInputFiles(path)
  await popup.locator('#replace').tap()
  await popup.waitFor({ state: 'hidden' })
  await advance(32)
  await manage.waitFor()
  assert.match(await gate.innerText(), /休息/)
  assert.equal(await gate.locator('[data-time=resume]:visible:enabled').count(), 0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('m')
  await page.keyboard.press('b')
  await page.touchscreen.tap(4, 4)
  assert(await gate.isVisible(), 'Escape and backdrop taps must not dismiss a break')
  assert.equal(await page.locator('#atlas').isVisible(), false, 'map or bag opened while locked')
  await page.reload()
  await manage.waitFor()
  assert.match(await gate.innerText(), /休息/)
  await advance(62)
  await resume.tap()
  await gate.waitFor({ state: 'hidden' })
  console.log('PASS session across reload and import, non-dismissible break, manual resume')

  // A math task already owns a native modal. The time limit must still come to the front.
  await page.locator('#island [data-do=map]').tap()
  await page.locator('#atlas [data-do=site-0]').tap()
  await page.locator('#atlas [data-do=task-0]').tap()
  await page.locator('#task-body').waitFor()
  await advance(64)
  await manage.waitFor()
  assert.match(await gate.innerText(), /今天/)
  await manage.tap()
  assert.deepEqual(await limits(), ['2', '1', '1'])
  await field('daily').fill('3')
  await field('pin').fill('987654')
  await submit()
  await gate.locator('[role=alert]').filter({ hasText: /\S/ }).waitFor()
  await page.reload()
  await manage.waitFor()
  assert.match(await gate.innerText(), /今天/)
  await advance(62)
  assert(await manage.isVisible(), 'a break must not reset the daily budget')
  await manage.tap()
  assert.deepEqual(await limits(), ['2', '1', '1'], 'incorrect PIN changed the daily cap')
  await field('daily').fill('3')
  await field('session').fill('2')
  await field('pin').fill(pin)
  await submit()
  await gate.locator('form').waitFor({ state: 'hidden' })
  if (await gate.isVisible()) await resume.tap()
  await settings.tap()
  await popup.locator('[data-act=playtime]').tap()
  assert.deepEqual(await limits(), ['3', '2', '1'])
  assert.deepEqual(errors, [])
  console.log('PASS daily lock, denied wrong PIN, verified parent extension')

  await field('pin').fill(pin)
  await gate.locator('summary').tap()
  await field('newPin').fill('0873')
  await field('confirmPin').fill('0874')
  await submit()
  await gate.getByText(/不一致/).waitFor()
  await field('confirmPin').fill('0873')
  await submit()
  await gate.waitFor({ state: 'hidden' })
  await page.reload()
  await settings.tap()
  await popup.locator('[data-act=playtime]').tap()
  await field('pin').fill(pin)
  await submit()
  await gate.getByText(/密码不正确/).waitFor()
  await field('pin').fill('0873')
  await submit()
  await gate.waitFor({ state: 'hidden' })
  await popup.locator('[data-act=close]').tap()
  console.log('PASS PIN change, confirmation mismatch and persistence')

  const spent = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.playtime.v1')).today)
  const visibility = (hidden) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  await visibility(true)
  const before = await spent()
  await page.clock.fastForward(600_000)
  await visibility(false)
  assert.equal(await spent(), before)
  await page.clock.fastForward(61_000)
  await manage.waitFor()
  assert.match(await gate.innerText(), /今天/)
  await page.clock.fastForward(24 * 3600 * 1000)
  await resume.waitFor()
  await page.clock.fastForward(300_000)
  assert.equal(await spent(), 0, 'the next day must not start automatically while the player is away')
  await resume.tap()
  await page.clock.fastForward(5_000)
  assert((await spent()) >= 5_000)
  assert.deepEqual(errors, [])
  console.log('PASS background pause, daily reset, no automatic play after reset')

  // A new household has no PIN yet. All three 20-minute sessions must still be enforced.
  const fresh = await browser.newPage({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true })
  fresh.setDefaultTimeout(10000)
  fresh.on('pageerror', (error) => errors.push(error.message))
  await fresh.clock.install({ time: new Date(2026, 11, 15, 10) })
  await fresh.goto(page.url())
  await fresh.locator('#island [data-do=map]').tap()
  await fresh.locator('#atlas [data-do=site-0]').tap()
  await fresh.locator('#atlas [data-do=task-0]').tap()
  await fresh.locator('.num-pad button').nth(3).tap()
  const firstDigit = fresh.locator('.num-ribbon button').first()
  assert.match(await firstDigit.getAttribute('aria-label'), /位，3/)
  for (let trip = 1; trip <= 3; trip++) {
    await fresh.clock.fastForward(20 * 60_000)
    const locked = fresh.locator('#playtime[open]')
    await locked.waitFor()
    assert.equal(
      await fresh.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.playtime.v1')).today),
      trip * 20 * 60_000,
    )
    if (trip === 3) {
      assert.match(await locked.innerText(), /今天/)
    } else {
      await locked.locator('[role=timer]').waitFor()
      await fresh.clock.fastForward(10 * 60_000)
      await locked.locator('[data-time=resume]').tap()
      assert.match(await firstDigit.getAttribute('aria-label'), /位，3/)
    }
  }
  assert.deepEqual(errors, [])
  console.log('PASS default limits without PIN, three trips and preserved partial answer')
} finally {
  await browser.close()
}
