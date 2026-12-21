import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright-core'
import QRCode from 'qrcode'
import { startShare } from '../scripts/share-server.mjs'

const tmp = await mkdtemp(join(tmpdir(), 'haihe-sandbox-'))
const qr = join(tmp, 'example.png')
await QRCode.toFile(qr, 'testing')
const name = '本机演示 · 安全转义 <测试>'
const service = await startShare({
  stateDir: tmp,
  env: { PORT: '0', WECHAT_NAME: name, WECHAT_QR: qr, PLAY_CODE: 'TEST-987654' },
})
let browser
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--disable-gpu'],
  })
  const errors = []
  for (const direct of [false, true]) {
    const p = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 } })
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.text().includes('Content Security Policy directive')) errors.push(m.text())
    })
    await p.goto(direct ? service.invitation : service.url)
    if (!direct) {
      await p.locator('summary').tap()
      assert((await p.locator('details p').innerText()).includes(name))
      await p.locator('#pass').fill('INCORRECT')
      await p.locator('[type=submit]').tap()
      await p.waitForSelector('[data-state=error]')
      assert.equal(await p.locator('#walk').count(), 0)
      await p.locator('#pass').fill('test-987654')
      await p.locator('[type=submit]').tap()
    }
    await p.waitForSelector('#walk')
    assert.equal(p.url(), service.url)
    assert.equal(await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0)
    await p.locator('#island [data-do=settings]').tap()
    await p.locator('.family-account summary').tap()
    const accountText = await p.locator('.family-account').innerText()
    assert(accountText.includes(name))
    assert.doesNotMatch(accountText, /CozeAI|发送|获取邀请/)
    assert.equal(await p.locator('.family-account img').getAttribute('src'), '/wechat-qr')
    await p.waitForFunction(() => document.querySelector('.family-account img').naturalWidth > 0)
    await p.reload()
    await p.waitForSelector('#walk')
    await p.locator('#island [data-do=journal]').tap()
    await p.locator('[data-do=collection]').tap()
    assert.equal(await p.locator('.idea-entry').count(), 110)
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS private invite URL, bad and valid codes, QR, settings, session, no service worker and full handbook.',
  )
} finally {
  await browser?.close()
  service.server.closeAllConnections()
  await new Promise((r) => service.server.close(r))
  await rm(tmp, { recursive: true, force: true })
}
