// Local, in-memory tests of the 27 story variants. No personal saves or live server.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { solveStory } from './daily-story-solve.mjs'

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
})
try {
  const bundle = await build({
    entryPoints: ['src/daily/story.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'game',
  })
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const styles = (
    await Promise.all(
      ['src/style.css', 'src/adventure.css', 'src/daily/story.css'].map((path) => readFile(path, 'utf8')),
    )
  ).join('\n')
  await page.setContent(
    '<meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
      styles +
      'body{overflow:auto;background:white}#daily-body{width:260px;margin: 0 auto;}</style><div id="daily-body"></div>',
  )
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const ids = await page.evaluate(() => Object.keys(game.story))
  assert.equal(ids.length, 9)
  for (const id of ids) {
    for (let v = 0; v < 3; v++) {
      for (const path of ['f5', 'extra'].includes(id) ? [0, 1] : [0]) {
        await page.evaluate(
          ({ id, v }) => {
            const host = document.querySelector('#daily-body')
            host.replaceChildren()
            window.validate = game.story[id](v).mount(host)
          },
          { id, v },
        )
        const before = await page.evaluate(() => window.validate())
        assert.equal(typeof before, 'string', id + ' empty')
        await solveStory(page, id, v, path)
        const answer = await page.evaluate(() => window.validate())
        assert.equal(answer, true, id + ' / ' + v + ' method ' + path + ' ' + answer)
        const overflow = await page.locator('#daily-body').evaluate((el) => el.scrollWidth - el.clientWidth)
        assert.ok(overflow <= 1, id + ' overflow ' + overflow)
      }
    }
    console.log('PASS', id)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
