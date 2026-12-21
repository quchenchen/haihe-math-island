// Standalone file, real touch input and fresh storage. No production test hooks.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'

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
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('Standalone network request ' + r.url())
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
  const press = (key, scope = '#atlas') =>
    page
      .locator(scope + ' [data-do="' + key + '"]')
      .first()
      .tap()
  const world = (key) => press(key, '#island')
  await world('settings')
  const account = page.locator('.family-account')
  assert.equal(await account.getAttribute('open'), null)
  await account.locator('summary').tap()
  assert.match(await account.innerText(), /CozeAI/)
  assert.doesNotMatch(await account.innerText(), /发送|获取邀请/)
  const qr = await account.locator('img').evaluate(async (img) => {
    await img.decode()
    return img.src
  })
  assert.equal(qr, 'data:image/png;base64,' + (await readFile('docs/images/cozeai-wechat.png')).toString('base64'))
  await page.locator('#popup [data-act="close"]').tap()
  console.log('PASS standalone QR matches the public original offline')
  await world('map')
  await press('race')
  await press('start-race')
  const route = [
    [0, -5],
    [-6, -3],
    [-14, 4],
    [-10, 12],
    [0, 17],
    [11, 12],
    [14, 3],
    [6, -6],
    [0, 1.4],
  ]
  for (const [i, [x, z]] of route.entries()) {
    const [fromX, fromZ] = i === 0 ? [0, 5] : (await read()).adventure.position
    const scale = 390 / 33
    await page.touchscreen.tap(195 + (x - fromX) * scale, 422 + (z - fromZ) * scale)
    if (i === 8) break
    await page.waitForFunction(
      ([x, z]) => {
        const [a, b] = JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure.position
        return Math.hypot(x - a, z - b) < 0.33
      },
      [x, z],
      { polling: 70, timeout: 12000 },
    )
    assert.match(await page.locator('#race-bar').innerText(), new RegExp(i + 1 + ' / 9'))
  }
  await page.waitForSelector('#atlas .congrats')
  const saved = await read()
  assert(saved.adventure.best > 0)
  assert(saved.adventure.bag[2] >= 4)
  assert(saved.adventure.marks.every((m) => m.wins === 0))
  await press('close')
  await world('map')
  await press('extra')
  await press('extraTask-3')
  assert.match(await page.locator('#atlas').innerText(), /海鸥队长的委托/)
  await press('close')
  console.log('PASS standalone nine rings, reward and locked finale')
  // Import a synthetic endgame save through the same restore dialog the player uses.
  for (let i = 0; i < 84; i += 3) Object.assign(saved.adventure.marks[i], { wins: 1, solo: 1, seed: 2 })
  saved.adventure.position = [0, 8, 0]
  await world('settings')
  await page
    .locator('#file')
    .setInputFiles({ name: 'endgame.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) })
  await page.locator('#replace').tap()
  await world('map')
  await press('extra')
  await press('vault')
  assert((await read()).adventure.position[1] < -25)
  await world('near')
  await press('extraTask-3')
  await page.locator('.task-options button').first().tap()
  await page.locator('#task-body input').nth(0).fill('2760')
  await page.locator('#task-body input').nth(1).fill('40')
  await press('check')
  await press('home')
  await page.reload()
  await page.waitForSelector('#walk')
  const result = (await read()).adventure
  assert(result.bonus[3])
  assert.equal(result.day, false)
  assert.equal(result.best, saved.adventure.best)
  assert.deepEqual(errors, [])
  console.log('PASS restored six lights, bridge, festival, replay after reload and offline assets')
} finally {
  await browser.close()
}
