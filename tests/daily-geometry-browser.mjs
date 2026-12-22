// Exercise each paper task and its two transfers in a narrow, isolated browser.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { solveGeometry } from './daily-geometry-solve.mjs'

const script = await build({
  entryPoints: ['src/daily/geometry.ts'],
  bundle: true,
  format: 'iife',
  globalName: 'dailyGeo',
  write: false,
})
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 720 }, hasTouch: true, isMobile: true })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const styles = ['src/style.css', 'src/adventure.css', 'src/daily/geometry.css']
    .map((path) => readFileSync(path, 'utf8'))
    .join('\n')
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${styles}
    body,html{overflow:auto;background:white}#daily-body{width:260px;margin:auto}</style><div id="daily-body"></div>`)
  await page.addScriptTag({ content: script.outputFiles[0].text })
  const ids = await page.evaluate(() => Object.keys(dailyGeo.geometry))
  assert.equal(ids.length, 9)
  const body = page.locator('#daily-body')
  for (const id of ids) {
    for (let v = 0; v < 3; v++) {
      const blank = await page.evaluate(
        ([id, v]) => {
          const root = document.getElementById('daily-body')
          root.replaceChildren()
          window.verify = dailyGeo.geometry[id](v).mount(root)
          return verify()
        },
        [id, v],
      )
      assert.notEqual(blank, true, id + ' allowed an empty answer')
      await solveGeometry(page, id, v)
      const answer = await page.evaluate(() => verify())
      assert.equal(answer, true, id + ' variant ' + v + ' ' + answer)
      const overflow = await body.evaluate((el) => el.scrollWidth - el.clientWidth)
      assert.ok(overflow < 2, id + ' overflow ' + overflow)
      if (id === 'd1' || id === 'd2') {
        await body.locator('.dg-adjust button').last().click()
        assert.notEqual(await page.evaluate(() => verify()), true, id + ' off by one accepted')
        await body.locator('.dg-adjust button').first().click()
        assert.equal(await page.evaluate(() => verify()), true, id + ' fine adjustment failed')
        // Also use a real touch in the SVG, rather than the slider.
        await body.locator('.dg-adjust button').last().click()
        const radians = ([140, 155, 75][v] * Math.PI) / 180
        const [x, y] =
          id === 'd1'
            ? [160 + 136 * Math.cos(radians), 153 - 136 * Math.sin(radians)]
            : [
                [125, 137],
                [62, 116],
                [173, 159],
              ][v]
        const surface = body.locator('.dg-draw')
        const scale = await surface.evaluate((el) => el.clientWidth / 320)
        await surface.tap({ position: { x: x * scale, y: y * scale } })
        assert.equal(await page.evaluate(() => verify()), true, id + ' touch drawing failed')
      }
    }
    console.log('PASS', id, 'paper and transfer variants')
  }
  // Hover must not displace a centred circular target before the click.
  const desktop = await browser.newPage({ viewport: { width: 1360, height: 860 } })
  await desktop.setContent(
    `<!doctype html><style>${styles}#daily-body{width:630px;margin:auto}</style><div id="daily-body"></div>`,
  )
  await desktop.addScriptTag({ content: script.outputFiles[0].text })
  for (const id of ['c3', 'f9']) {
    await desktop.evaluate((id) => {
      const body = document.querySelector('#daily-body')
      body.replaceChildren()
      window.verify = dailyGeo.geometry[id](0).mount(body)
    }, id)
    await solveGeometry(desktop, id, 0)
    assert.equal(await desktop.evaluate(() => verify()), true, id + ' pointer hover')
  }
  console.log('PASS desktop mouse selections on wheel and grid')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
