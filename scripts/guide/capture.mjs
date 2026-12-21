// Run against an isolated browser profile. All screenshots come from the built
// game. A synthetic six-light save opens the finale without using a player's data.
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { startShare } from '../share-server.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { TRIPS } from '../../src/game.ts'
import { schedules, destination } from '../../src/dispatch.ts'
import { offsets, sizes } from '../../src/progress.ts'
import { book } from '../../src/methods/catalog.ts'

const out = 'docs/images/guide'
const stage = 'tmp/guide'
await mkdir(out, { recursive: true })
await mkdir(stage, { recursive: true })
const requested = process.argv.slice(2)
const want = (part) => !requested.length || requested.includes(part)
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
const errors = []
const index = (n) => String(n + 1).padStart(3, '0')
async function session(flat, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1.6,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(e.message))
  if (flat)
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (name, ...args) {
        return name === 'webgl2' ? null : original.call(this, name, ...args)
      }
    })
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  await page.waitForSelector('#walk')
  await page.evaluate(() => document.fonts.ready)
  const hit = (selector, i = 0) =>
    page
      .locator(selector)
      .nth(i)
      .evaluate((el) => {
        if (el.disabled || !el.getClientRects().length) throw new Error('Unavailable: ' + el.outerHTML.slice(0, 140))
        el.click()
      })
  const world = (key) => hit('#island [data-do="' + key + '"]')
  const tap = (key) => hit('#atlas [data-do="' + key + '"]')
  const boat = (key) => hit('[data-act="' + key + '"]')
  const photo = async (label, selector = '#atlas') => {
    const name = typeof label === 'number' ? index(label) : label
    const target = selector ? page.locator(selector) : page
    if (selector) {
      await target.waitFor({ state: 'visible' })
      const box = await target.evaluate((el) => [el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth])
      assert(
        box.every((d) => d <= 2),
        'Overflow in ' + name + ' ' + box,
      )
    }
    await target.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 88, animations: 'disabled' })
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')))
  const unlock = async () => {
    const save = await read()
    for (let i = 0; i < 84; i += 3) Object.assign(save.adventure.marks[i], { wins: 1, solo: 1, seed: 2 })
    await world('settings')
    await page
      .locator('#file')
      .setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)) })
    await hit('#replace')
  }
  return { page, world, tap, boat, hit, photo, unlock, read }
}

async function panels() {
  const { page, world, tap, boat, hit, photo, unlock } = await session(true, 468, 1270)
  const collected = []
  async function task(id) {
    const info = await page.locator('#atlas.is-task').evaluate((el) => ({
      title: el.querySelector('h2').innerText.trim(),
      route: el.querySelector('.task-route > span').innerText.trim(),
      prompt: el.querySelector('.is-prompt').innerText.trim(),
    }))
    assert(info.title && info.prompt && info.route)
    if (id === 0) for (const n of [3, 0, 0, 4]) await hit('.num-pad button', n)
    if (id === 42) await hit('.num-tiles button', 0)
    if (id === 75) for (let i = 0; i < 5; i++) await hit('[aria-label="直沽加一格"]')
    if (id === 88) for (const i of [6, 7, 8]) await hit('.lookout-cells button', i)
    if (id === 89) for (const i of [6, 9, 10, 11, 12]) await hit('.mirror-board button', i)
    if (id === 90)
      for (const a of ['[data-face="0"]', '[data-face="2"]', '[data-bake]', '[data-face="1"]', '[data-face="4"]'])
        await hit(a)
    if (id === 91) for (let i = 0; i < 20; i++) await hit('.window-pane button', i)
    await photo(id)
    await tap('method')
    assert.equal(await page.locator('#thinking-name').textContent(), book[id].name)
    await hit('#thinking footer button')
    collected.push({ id, ...info })
  }
  await world('map')
  await photo('map')
  for (const [site, start] of offsets.entries()) {
    await tap('site-' + site)
    await photo('station-' + (site + 1))
    for (let id = start; id < start + sizes[site] * 3; id++) {
      await tap('task-' + id)
      await task(id)
      await tap('site-' + site)
    }
    await tap('map')
    console.log('Captured main tasks through', collected.length)
  }
  await tap('extra')
  await photo('quests')
  for (let i = 0; i < 3; i++) {
    await tap('extraTask-' + i)
    await task(84 + i)
    await tap('extra')
  }
  await tap('close')
  await unlock()
  await world('map')
  await tap('extra')
  await photo('lights')
  await tap('extraTask-3')
  await task(87)
  await tap('close')
  await world('map')
  await tap('wharf')
  await photo('wharf')
  for (let i = 0; i < 6; i++) {
    await tap('play-' + i)
    await task(88 + i)
    await tap('wharf')
  }
  await tap('close')
  assert.equal(collected.length, 94)
  await writeFile(stage + '/panels.json', JSON.stringify(collected, null, 2))
  await world('ferry')
  await page.waitForSelector('#panel')
  await boat('log')
  await photo('log', '#popup')
  await boat('dispatch')
  for (const [i, q] of schedules.entries()) {
    if (i) await boat('another')
    await photo(100 + i, '#popup')
    await hit('[data-send="' + destination(q) + '"]')
    if (i === 0) await photo('dispatch-review', '#popup')
  }
  await page.close()
  console.log('Captured side quests, wharf and all six passenger charts')
}

async function help() {
  const { page, world, tap, boat, hit, photo } = await session(true, 468, 1500)
  await world('settings')
  await photo('settings', '#popup')
  await hit('.family-account summary')
  await page.locator('.family-account img').evaluate((img) => img.decode())
  await photo('account', '.family-account')
  await boat('close')
  await world('map')
  await tap('site-0')
  await tap('task-0')
  for (const n of [3, 0, 0, 4]) await hit('.num-pad button', n)
  await tap('method')
  await photo('observe', '#thinking')
  await hit('#thinking [data-think=reveal]')
  await hit('.think-example summary')
  await photo('example', '#thinking')
  await hit('#thinking footer button')
  for (const n of [0, 0, 8, 0]) await hit('.num-pad button', n)
  await tap('check')
  await page.waitForSelector('#atlas.is-success')
  await photo('reward')
  await tap('method')
  await photo('review', '#thinking')
  await hit('#thinking footer button')
  await tap('close')
  await world('journal')
  await photo('journal')
  await tap('collection')
  await photo('book')
  await tap('close')
  await world('map')
  await tap('site-0')
  await tap('task-2')
  for (const n of ['30004', '300040']) {
    await page.locator('#task-body input').fill(n)
    await tap('check')
  }
  await photo('mistake')
  await tap('close')
  await world('map')
  await tap('extra')
  await tap('extraTask-2')
  for (const [i, answer] of ['24', '12', '23'].entries()) await page.locator('#task-body input').nth(i).fill(answer)
  await tap('check')
  await tap('close')
  await world('map')
  await tap('site-1')
  await tap('task-22')
  for (let i = 0; i < 3; i++) await page.locator('#task-body button').filter({ hasText: '右移 10°' }).click()
  await tap('check')
  await tap('close')
  await world('bag')
  await photo(106)
  await tap('close')
  await world('builder')
  await page.locator('[data-plan="manual"]').click()
  for (const [i, n] of [
    [64, 1],
    [65, 2],
    [66, 3],
    [67, 2],
    [68, 1],
  ]) {
    await tap('cell-' + i)
    for (let j = 0; j < n; j++) await tap('lay')
  }
  await photo(107)
  await tap('close')
  await world('map')
  await tap('race')
  await photo('race-start')
  await page.close()
  console.log('Captured learning loop and build panels')
}

async function worldViews() {
  const { page, world, tap, boat, hit, photo } = await session(false, 438, 810)
  const wait = (ms) => page.waitForTimeout(ms)
  await wait(650)
  await photo('start', null)
  await world('map')
  await tap('race')
  await tap('start-race')
  await page.waitForSelector('#race-bar:not([hidden])')
  await wait(450)
  await photo(108, null)
  await world('stop-race')
  if (await page.locator('#atlas[open]').count()) await tap('close')
  await world('ferry')
  await page.waitForSelector('#panel')
  await wait(700)
  await photo('harbor', null)
  for (const [i, trip] of TRIPS.entries()) {
    if (i) {
      await boat('log')
      await hit('[data-trip="' + i + '"]')
    }
    await page.waitForFunction((title) => document.querySelector('#title').textContent === title, trip.title)
    await hit('[data-dock="' + [0, 1, 2, 2, 0, 1][i] + '"]')
    await wait(800)
    await photo(94 + i, null)
    if (i === 0) {
      for (let n = 0; n < 2; n++) await boat('plus')
      await wait(300)
      await photo('boarding', null)
    }
  }
  await boat('build')
  await page.waitForSelector('#toolbox')
  await wait(800)
  await photo(109, null)
  await page.close()
  console.log('Captured 3D world, voyages, race and house')
}
async function festival() {
  const { page, world, tap, hit, photo, unlock } = await session(false, 1000, 580)
  await page.waitForTimeout(800)
  await photo('plaza', null)
  await unlock()
  await world('map')
  await tap('extra')
  await tap('vault')
  await page.waitForTimeout(850)
  await photo('vault', null)
  await world('near')
  await tap('extraTask-3')
  await hit('.task-options button')
  await page.locator('#task-body input').nth(0).fill('2760')
  await page.locator('#task-body input').nth(1).fill('40')
  await tap('check')
  await tap('home')
  await page.waitForTimeout(1550)
  await photo('festival', null)
  await page.close()
}
async function invitation() {
  const { server, url } = await startShare({ env: { PORT: '0', PLAY_CODE: randomUUID() } })
  try {
    const page = await browser.newPage({
      viewport: { width: 420, height: 770 },
      deviceScaleFactor: 1.6,
      hasTouch: true,
      isMobile: true,
    })
    await page.goto(url)
    await page.locator('#entry').waitFor()
    await page.screenshot({ path: out + '/invite.jpg', quality: 89 })
    await page.close()
  } finally {
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
  }
}
try {
  if (want('festival')) await festival()
  if (want('invite')) await invitation()
  if (want('panels')) await panels()
  if (want('help')) await help()
  if (want('world')) await worldViews()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
