import { checkWharf } from './wharf-browser.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'

// Test only the compiled game on a temporary loopback address. Never read the player's profile.
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const name = url.pathname === '/' ? '/index.html' : url.pathname
  try {
    const path = resolve('dist', '.' + name)
    if (!path.startsWith(resolve('dist') + '/')) throw Error()
    const bytes = await readFile(path)
    res.writeHead(200, {
      'content-type':
        { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[
          extname(path)
        ] || 'text/plain',
    })
    res.end(bytes)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port + '/'
const args =
  process.platform === 'darwin'
    ? ['--enable-gpu', '--enable-unsafe-swiftshader']
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const errors = []
let browser
try {
  browser = await chromium.launch({
    headless: true,
    args,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  })
  for (const flat of [true, false]) {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(60000)
    page.on('pageerror', (e) => errors.push(e.message))
    if (flat)
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (t, ...args) {
          return t === 'webgl2' ? null : original.call(this, t, ...args)
        }
      })
    await page.goto(url)
    const click = async (act) =>
      page
        .locator('[data-act="' + act + '"]')
        .first()
        .tap()
    const dock = (i) => page.locator('[data-dock="' + i + '"]').tap()
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')))
    async function edit(i, n) {
      await dock(i)
      for (let a = 0; a < Math.abs(n); a++) await click(n > 0 ? 'plus' : 'minus')
    }
    const text = (sel) => page.locator(sel).innerText()
    const todo = (name, scope = '#atlas') =>
      page
        .locator(scope + ' [data-do="' + name + '"]')
        .first()
        .tap()
    const world = (name) => todo(name, '#island')
    const open = async (site, id) => {
      await world('map')
      await todo('site-' + site)
      await todo('task-' + id)
      await page.waitForSelector('#task-body')
    }
    const check = async (id) => {
      await todo('check')
      const mark = (await saved()).adventure.marks[id]
      assert.equal(mark.wins, 1, id + ' ' + (await page.locator('#atlas').innerText()))
      await todo('close')
    }
    await page.waitForSelector('#walk')
    await world('day')
    assert.equal((await saved()).adventure.day, false)
    await world('day')
    await world('view')
    if (!flat) await world('view')
    await world('jump')
    await open(0, 0)
    await todo('check')
    await todo('check')
    assert.equal((await saved()).adventure.marks[0].misses, 1)
    await todo('hint')
    for (const digit of '30040080') await page.locator('.num-pad button').nth(+digit).tap()
    await check(0)
    assert.equal((await saved()).adventure.marks[0].retry, true)
    await world('journal')
    assert(await page.locator('#atlas [data-do="suggest-0"]').isVisible())
    await todo('review-0')
    assert.equal((await saved()).adventure.marks[0].seed, 2)
    await todo('close')
    await open(2, 42)
    for (const pos of [0, 3, 3, 4]) await page.locator('.num-tiles button').nth(pos).tap()
    await check(42)
    await open(1, 22)
    for (let i = 0; i < 3; i++) await page.locator('#task-body button').filter({ hasText: '右移 10°' }).tap()
    await check(22)
    await open(3, 45)
    for (const text of ['包子拼盘', '豆浆']) await page.locator('.life-shelf button').filter({ hasText: text }).tap()
    await check(45)
    await open(4, 67)
    for (let i = 0; i < 3; i++) await page.locator('#task-body button').filter({ hasText: '上底缩短' }).tap()
    await check(67)
    await open(5, 75)
    for (const [name, num] of [
      ['直沽', 5],
      ['棉三', 2],
      ['金茂', 4],
    ]) {
      for (let i = 0; i < num; i++) await page.locator('[aria-label="' + name + '加一格"]').tap()
    }
    await check(75)
    await world('bag')
    await todo('craft-0')
    assert((await saved()).adventure.worn[0])
    await todo('close')
    await world('builder')
    await page.locator('[data-plan="manual"]').click()
    await todo('cell-55')
    await todo('lay')
    assert.deepEqual((await saved()).adventure.builds[55], [0])
    await todo('buildUndo')
    assert.deepEqual((await saved()).adventure.builds[55], [])
    await todo('visit')
    await world('map')
    await todo('extra')
    await todo('extraTask-2')
    for (const [i, v] of ['24', '12', '23'].entries()) await page.locator('#task-body input').nth(i).fill(v)
    await todo('check')
    assert((await saved()).adventure.bonus[2])
    await todo('close')
    await world('map')
    await todo('race')
    await todo('start-race')
    await world('stop-race')
    if (flat) await checkWharf(page)
    await world('ferry')
    await page.waitForSelector('#panel')
    console.log('PASS six math stations, alternate review seed, craft, building, bonus and ferry transfer')
    await click('settings')
    assert((await text('#popup')).includes(flat ? '平面模式' : '3D 模式'))
    assert.equal(await page.locator('.family-account[open]').count(), 0)
    await page.locator('.family-account summary').tap()
    assert.match(await text('.family-account'), /CozeAI/)
    assert.doesNotMatch(await text('.family-account'), /发送|获取邀请/)
    await page.locator('.family-account img').evaluate((img) => img.decode())
    await click('close')
    await click('sound')
    await click('log')
    await click('dispatch')
    await page.locator('[data-send="1"]').tap()
    assert.match(await text('.dispatch-feedback'), /少了 4 人/)
    await page.locator('[data-send="0"]').tap()
    assert.match(await text('.dispatch-feedback'), /船到直沽/)
    await click('another')
    await page.locator('[data-send="1"]').tap()
    assert.match(await text('.dispatch-feedback'), /20 人/)
    await click('close')
    await edit(1, 10)
    await click('go')
    assert.match(await text('#tips'), /直沽/)
    await click('minus')
    await click('undo')
    assert.deepEqual((await saved()).plans[0], [0, 10, 0])
    await click('minus')
    await click('minus')
    await edit(0, 2)
    await click('hint')
    assert.equal((await saved()).helped[0], false)
    await click('log')
    await page.locator('[data-trip="2"]').tap()
    await click('log')
    await page.locator('[data-trip="0"]').tap()
    assert.deepEqual((await saved()).plans[0], [2, 8, 0])
    await page.reload()
    await world('ferry')
    await click('go')
    await page.waitForSelector('dialog.success[open]')
    assert.equal((await saved()).independent[0], true)
    await click('rewardBuild')
    await page.waitForSelector('#toolbox')
    assert.equal((await saved()).current, 1)
    const initial = (await saved()).blocks
    // Tap the same visible grass cell twice, then undo.
    await page.touchscreen.tap(188, 455)
    await page.touchscreen.tap(188, 455)
    assert.notDeepEqual((await saved()).blocks, initial)
    await click('revert')
    assert.deepEqual((await saved()).blocks, initial)
    if (!flat) await click('turn')
    await click('build')
    await page.setViewportSize({ width: 844, height: 390 })
    await click('hint')
    assert.equal((await saved()).helped[1], true)
    await edit(0, 4)
    await edit(1, 8)
    await click('go')
    await page.waitForSelector('dialog.success[open]')
    assert.equal((await saved()).independent[1], false)
    await click('next')
    await page.waitForFunction(() => document.querySelector('#title').textContent === '午后换班')
    if (flat) {
      for (const plan of [
        [6, 4, 0],
        [3, 0, 7],
        [4, 3, 3],
        [5, 5, 0],
      ]) {
        for (const [i, n] of plan.entries()) if (n) await edit(i, n)
        await click('go')
        await page.waitForSelector('dialog.success[open]')
        await click('next')
        await page.waitForSelector('dialog[open]', { state: 'hidden' })
      }
      assert((await saved()).completed.every((x) => x))
      await click('settings')
      const event = page.waitForEvent('download')
      await click('export')
      const file = await (await event).path()
      await click('close')
      await click('sound')
      assert.equal((await saved()).sound, true)
      await click('settings')
      await page.locator('#file').setInputFiles(file)
      await page.locator('#replace').tap()
      assert.equal((await saved()).sound, false)
      assert((await saved()).completed.every((x) => x))
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
      await page.context().setOffline(true)
      await page.reload()
      await page.waitForSelector('#walk')
      assert.equal((await saved()).adventure.marks[42].wins, 1)
      await world('ferry')
      await page.waitForSelector('#panel')
      assert((await saved()).completed.every((x) => x))
      await page.context().setOffline(false)
    }
    assert.deepEqual(errors, [])
    console.log(
      flat
        ? 'PASS 2D full voyage, build, save, restore, offline'
        : 'PASS 3D touch voyage, full boat, rotation, building, undo and replay',
    )
    await page.close()
  }
} finally {
  await browser?.close()
  server.close()
}
