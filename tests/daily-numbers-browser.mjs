// Standalone check for all numeric mechanisms at a narrow available content width.
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { solveNumbers } from './daily-numbers-solve.mjs'

const out = await build({
  configFile: false,
  logLevel: 'error',
  build: { lib: { entry: 'src/daily/numbers.ts', name: 'dailyGame', formats: ['iife'] }, write: false },
})
const bundle = (Array.isArray(out) ? out[0] : out).output[0].code
const b = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--disable-webgl'],
})
try {
  const page = await b.newPage({ viewport: { width: 320, height: 760 }, hasTouch: true })
  page.setDefaultTimeout(4500)
  await page.setContent(
    '<!doctype html><meta charset="UTF-8"><style>' +
      ['src/style.css', 'src/adventure.css', 'src/daily/numbers.css'].map((x) => readFileSync(x, 'utf8')).join('') +
      'body,html{overflow:auto;background:white}#daily-body{display:grid;gap:8px;width:260px;margin:auto;} #daily-body>*{min-width:0}</style><div id="daily-body"></div>',
  )
  await page.addScriptTag({ content: bundle })
  const ids = await page.evaluate(() => Object.keys(dailyGame.numbers))
  assert.equal(ids.length, 14)
  for (const id of ids) {
    for (let v = 0; v < 3; v++) {
      const blank = await page.evaluate(
        ([id, v]) => {
          const el = document.getElementById('daily-body')
          el.innerHTML = ''
          window.check = dailyGame.numbers[id](v).mount(el)
          return check()
        },
        [id, v],
      )
      assert.notEqual(blank, true, id + ' accepted empty')
      await solveNumbers(page, id, v)
      const result = await page.evaluate(() => {
        const el = document.getElementById('daily-body')
        return [check(), el.scrollWidth - el.clientWidth]
      })
      assert.equal(result[0], true, id + ' v' + v + ' ' + result[0])
      assert(result[1] <= 1, id + ' overflows by ' + result[1])
      if (id === 'c2') {
        const boxed = await page.locator('.dn-herb svg').evaluate((svg) => {
          const bounds = svg.querySelector('rect[stroke-dasharray]').getBBox()
          return [...svg.querySelectorAll('text')]
            .filter((el) => {
              const pt = el.getBBox()
              const x = pt.x + pt.width / 2
              const y = pt.y + pt.height / 2
              return x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height
            })
            .reverse()
            .map((el) => el.textContent)
            .join('')
        })
        assert.equal(boxed, ['648', '585', '15808'][v], 'the arrow must highlight exactly the intended digits')
      }
      if (id === 'f8') {
        await page.locator('.dn-code input').first().dispatchEvent('input')
        assert.notEqual(await page.evaluate(() => check()), true, 'edited guess requires a fresh verification')
      }
      if (id.startsWith('k2')) {
        await page.locator('.dn-shift').last().locator('button').first().click()
        assert.notEqual(await page.evaluate(() => check()), true, 'wrong partial alignment accepted')
      }
    }
    console.log('PASS', id, 'original and two transfers')
  }
} finally {
  await b.close()
}
