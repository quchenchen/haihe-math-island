// Use the standalone game in a fresh profile. All progress in these screenshots is earned through the UI.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
const shots = process.argv.includes('--shots')
const dir = 'docs/images/harbor'
if (shots) await mkdir(dir, { recursive: true })
const args = shots ? ['--enable-gpu', '--enable-unsafe-swiftshader', '--window-size=1600,1000'] : ['--disable-webgl']
const browser = await chromium.launch({
  args,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
})
try {
  const page = await browser.newPage({
    viewport: shots ? { width: 1600, height: 1000 } : { width: 360, height: 740 },
    reducedMotion: 'reduce',
    hasTouch: !shots,
    isMobile: !shots,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  if (shots) assert.ok(await page.locator('#walk').evaluate((el) => !!el.getContext('webgl2')))
  await page.waitForSelector('#walk')
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure.harbor)
  const snap = async (label) => {
    if (await page.locator('#atlas[open]').count())
      assert.equal(await page.locator('#atlas').evaluate((d) => d.scrollWidth - d.clientWidth), 0, label)
    if (!shots) return
    console.log('shooting', label)
    await page.waitForTimeout(450)
    await page.screenshot({ path: dir + '/' + label + '.jpg', quality: 90, animations: 'disabled' })
  }
  const hit = async (sel, n = 0) => {
    const it = page.locator(sel).nth(n)
    if (!shots) return it.tap()
    await it.evaluate((el) => {
      if (el.disabled || !el.getClientRects().length) throw Error('cannot click ' + el.outerHTML.slice(0, 130))
      el.click()
    })
  }
  const doIt = (a) => hit('[data-do="' + a + '"]')
  const order = (a) => hit('[data-order="' + a + '"]')
  const plan = (a) => hit('[data-plan="' + a + '"]')
  const cell = (i) => hit('.sv-grid button', i)
  const choice = (i) => hit('#task-body .task-options button', i)
  const fill = (n, v) => page.locator('#task-body input').nth(n).fill(String(v))
  const done = async (count) => {
    await order('check')
    const l = (await save()).log
    assert.equal(l.count, count, await page.locator('#atlas').innerText())
  }
  await doIt('orders')
  await snap('board')
  await order(33)
  await order('method')
  await hit('#thinking footer button')
  await cell(4)
  await cell(9)
  await snap('location')
  await done(1)
  assert.ok((await save()).log.cards[33].solo)
  await order('next')
  for (let i = 0; i < 5; i++) await hit('.sv-adjust button', 1)
  await choice(1)
  await fill(0, 8)
  await snap('chart')
  await done(2)
  await order('plan')
  await plan('commit')
  await plan('supply')
  await fill(0, 12)
  await fill(1, 192)
  await snap('supply')
  await done(3)
  assert.ok((await save()).districts[0].lit)
  assert.match(await page.locator('#atlas').innerText(), /这轮 3 单/)
  await order('next')
  await cell(17)
  await cell(16)
  await done(4)
  assert.ok((await save()).log.cards[33].seal)
  await snap('seal')
  await order('next')
  await fill(0, 6)
  await done(5)
  await order('next')
  await hit('.sv-adjust button', 1)
  await choice(2)
  await fill(0, 50)
  await done(6)
  assert.ok((await save()).log.cards[30].seal)
  await order('plan')
  await plan('supply')
  await fill(0, 60)
  await fill(1, 9)
  await done(7)
  assert.ok((await save()).log.cards[19].seal)
  await order('plan')
  for (let i = 1; i <= 6; i++) await plan('commit')
  const h = await save()
  assert.equal(h.districts.length, 7)
  assert.equal(await page.locator('.hp-routes button').filter({ hasText: '3/3' }).count(), 3)
  await snap('plan')
  await plan('expert')
  await snap('challenge')
  await plan('view')
  await page.waitForTimeout(shots ? 1300 : 80)
  await snap('town')
  await page.reload()
  await page.waitForSelector('#walk')
  assert.deepEqual(await save(), h)
  console.log('PASS 7 orders, 3 independent tests and 7 actual buildings, all main routes, restore')
  await doIt('orders')
  await hit('.hr-group summary')
  await hit('.hr-card[data-order="0"]')
  await snap('abacus')
  await order('hint')
  await order('reset')
  await doIt('close')
  await page.reload()
  await page.waitForSelector('#walk')
  assert.ok((await save()).log.cards[0].assisted)
  await doIt('orders')
  await hit('.hr-job [data-order="0"]')
  await order('check')
  await order('check')
  assert.equal((await save()).log.cards[0].mistakes, 1)
  assert.deepEqual(errors, [])
  console.log('PASS assisted, reset and reload never erase the review flag, unchanged answers counted once')
} finally {
  await browser.close()
}
