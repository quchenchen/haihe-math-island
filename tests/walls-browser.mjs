// Standalone regression with real input. Use --3d to require the WebGL renderer.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const webgl = process.argv.includes('--3d')
const viewport = { width: 390, height: 844 }
const key = 'haihe-island.save.v1'
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: webgl ? ['--enable-gpu', '--enable-unsafe-swiftshader'] : ['--disable-webgl'],
})
try {
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  page.setDefaultTimeout(webgl ? 90000 : 15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('Standalone network request ' + r.url())
  })
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const pos = async () => (await read()).adventure.position
  const tap = (action, scope = '#island') =>
    page
      .locator(scope + ' [data-do="' + action + '"]')
      .first()
      .tap()
  const restore = async (save) => {
    await tap('settings')
    await page.locator('#file').setInputFiles({
      name: 'yard.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(save)),
    })
    await page.locator('#replace').tap()
    await page.waitForSelector('#popup[open]', { state: 'hidden' })
  }
  // The game caps a slow frame at 95 ms. Count rendered time so a busy
  // software GPU cannot turn a long key press into a couple of movement steps.
  const advanceFrames = (ms) =>
    page.evaluate(
      (amount) =>
        new Promise((resolve) => {
          let previous = performance.now()
          const frame = (t) => {
            if (t - previous >= 30) {
              amount -= Math.min(95, t - previous)
              previous = t
            }
            if (amount <= 0) resolve()
            else requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        }),
      ms,
    )
  // Position is saved when motion stops. Allow at least two simulation ticks after keyup.
  const walk = async (keys, ms) => {
    for (const k of keys) await page.keyboard.down(k)
    await advanceFrames(ms)
    for (const k of keys.toReversed()) await page.keyboard.up(k)
    await advanceFrames(170)
    return pos()
  }
  await page.goto(pathToFileURL('海河数学奇幻岛-单机版.html').href)
  await page.waitForSelector('#walk')
  const mode = webgl ? 'webgl2' : '2d'
  assert.ok(
    await page.locator('#walk').evaluate((canvas, mode) => !!canvas.getContext(mode), mode),
    'expected ' + mode,
  )
  console.log('Testing offline', mode)
  const fresh = await read()
  // The eighth row spans world x = 28..40, z = 6..7. Start on its south side.
  const row = 7 * 12
  const yard = (x = 34.5, z = 9.5) => {
    const save = structuredClone(fresh)
    save.adventure.position = [x, z, 0]
    for (let col = 0; col < 12; col++) save.adventure.builds[row + col] = [0, 0, 1]
    return save
  }
  const atWall = ([x, z], label) => {
    assert.ok(x > 28 && x < 40 && z >= 7.46 && z < 8, label + ' expected south of wall, got ' + [x, z])
  }
  await restore(yard())
  assert.deepEqual(await pos(), [34.5, 9.5, 0])
  const stopped = await walk(['w'], 1100)
  atWall(stopped, 'walk')
  const slide = await walk(['ArrowUp', 'ArrowRight'], 580)
  atWall(slide, 'diagonal')
  assert.ok(slide[0] > stopped[0] + 0.8, 'diagonal input should slide along the wall')
  const jump = yard()
  // Also test a fast avatar with the highest jump the player can equip.
  for (const i of [0, 1]) jump.adventure.crafts[i] = jump.adventure.worn[i] = true
  await restore(jump)
  atWall(await walk(['Space', 'ArrowUp'], 1250), 'jump with boots and backpack')
  console.log('PASS keyboard stops, diagonal sliding and boosted jump against three layers')

  await restore(yard())
  await advanceFrames(170)
  const x = viewport.width / 2
  // With the default third-person pitch, a tap just below center projects
  // onto the ground beyond this wall. In plan view use its explicit map scale.
  const y = viewport.height / 2 + (webgl ? 22 : -7.5 * Math.min(viewport.width / 33, viewport.height / 32))
  assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [x, y]), 'walk')
  await page.touchscreen.tap(x, y)
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).adventure.position[1] < 8, key)
  atWall(await pos(), 'tap beyond the wall')
  console.log('PASS tapping beyond a wall does not walk through it')

  // Carve a doorway with the real editor and walk through it without reloading.
  await tap('builder')
  await page.locator('[data-plan="manual"]').tap()
  for (const col of [5, 6, 7]) {
    await tap('cell-' + (row + col), '#atlas')
    for (let i = 0; i < 3; i++) await tap('take', '#atlas')
  }
  await tap('close', '#atlas')
  const edited = (await read()).adventure.builds
  assert.deepEqual(edited.slice(row + 5, row + 8), [[], [], []])
  assert.equal(edited[row + 4].length, 3)
  assert.equal(edited[row + 8].length, 3)
  const through = await walk(['w'], 1000)
  assert.ok(through[1] < 5.9 && Math.abs(through[0] - 34.5) < 0.1, 'walk through the new gap ' + through)
  console.log('PASS removing blocks immediately opens the route')

  const inside = yard(34.5, 6.5)
  const checkRecovery = async (source) => {
    const {
      position: [x, z],
      builds,
    } = (await read()).adventure
    assert.deepEqual(builds, inside.adventure.builds, source + ' must preserve every block')
    assert.ok(x >= 28 && x < 40 && z >= -1 && z < 11, source + ' should recover within yard ' + [x, z])
    const index = Math.floor(z + 1) * 12 + Math.floor(x - 28)
    assert.equal(builds[index].length, 0, source + ' must land on an empty cell')
    assert.ok(z < 6 || z > 7, source + ' must be clear of the wall')
  }
  await restore(inside)
  await checkRecovery('import')
  // Simulate an old local save from before walls were solid. A dialog pauses
  // pagehide's live-position autosave, so it cannot overwrite this fixture.
  await tap('settings')
  await page.evaluate(([k, json]) => localStorage.setItem(k, json), [key, JSON.stringify(inside)])
  await page.reload()
  await page.waitForSelector('#walk')
  await checkRecovery('reload')
  assert.deepEqual(errors, [])
  console.log('PASS import and reload rescue a player inside a wall and keep all blocks')
} finally {
  await browser.close()
}
