// node tests/harbor-number-browser.mjs
// Mount each manipulative in a clean, temporary browser. No local player saves.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
let browser
try {
  await server.listen()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route(origin + '/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/src/style.css">
    <link rel="stylesheet" href="/src/adventure.css">
    <link rel="stylesheet" href="/src/harbor/number.css">
    <dialog open id="atlas" class="is-task"><div class="atlas-inner"><p class="is-prompt"></p><div id="task-body"></div></div></dialog>`,
    }),
  )
  await page.goto(origin)
  for (const width of [320, 390, 1080]) {
    await page.setViewportSize({ width, height: 800 })
    const count = await page.evaluate(async () => {
      const { numberJob } = await import('/src/harbor/number.ts')
      const { readAmount } = await import('/src/jobs/bank.ts')
      const host = document.querySelector('#task-body')
      const list = (q) => Array.from(host.querySelectorAll(q))
      const tap = (q, i) => list(q)[i].click()
      function choose(text) {
        const target = list('.task-options button').find((b) => b.textContent === text)
        if (!target) throw Error('Missing ' + text)
        target.click()
      }
      const fill = (...numbers) =>
        numbers.forEach((n, i) => {
          list('input')[i].value = String(n)
          list('input')[i].dispatchEvent(new Event('input'))
        })
      let count = 0
      for (let g = 0; g < 19; g++)
        for (const s of [0, 1])
          for (const seed of [1, 2, 7, 16]) {
            const job = numberJob(g, s, seed)
            host.replaceChildren()
            document.querySelector('.is-prompt').textContent = job.prompt
            const check = job.mount(host)
            const verify = (cond, msg) => {
              if (!cond) throw Error(job.title + ' ' + seed + ' ' + msg)
            }
            verify(check() !== true, 'empty attempt')
            const rail = (i) => list('.hn-rails > *')[i]
            const clickDigit = (x) => tap('.hn-strip button', x)
            const nums = (txt) => txt.match(/\d+/g).map(Number)
            const data = nums(job.why)
            if (g === 0) {
              if (!s) {
                let n = 0
                for (let i = 0; i < 8; i++) {
                  const active = [...rail(i).querySelectorAll('i')].map((b) => b.classList.contains('lit'))
                  n = n * 10 + active.slice(1).filter(Boolean).length + 5 * Number(active[0])
                }
                fill(n)
                choose(readAmount(n))
              } else {
                const target = String(data[2])
                for (let i = 0; i < 8; i++) {
                  rail(i).click()
                  const n = Number(target[i])
                  if (!!rail(i).querySelector('i.lit:first-child') !== n >= 5) tap('.hn-controls > button', 0)
                  tap('.hn-lower button', n % 5)
                }
              }
            }
            if (g === 1) {
              const number = list('.hn-strip button')
                .map((b) => b.textContent)
                .join('')
              const digit = nums(job.prompt)[0]
              verify([...number].filter((n) => Number(n) === digit).length === 2, 'repeated digit')
              const i = s ? number.lastIndexOf(String(digit)) : number.indexOf(String(digit))
              clickDigit(i)
              fill(digit * 10 ** (7 - i), s ? Number(number.slice(4)) : Number(number.slice(0, 4)))
            }
            if (g === 2) {
              list('.hn-lots button')
                .sort((a, b) => (Number(a.lastChild.textContent) - Number(b.lastChild.textContent)) * (s ? -1 : 1))
                .forEach((b) => b.click())
            }
            if (g === 3) fill(...(s ? [data[2], data[3]] : [data[1], data[3]]))
            if (g === 4) {
              const number = list('.hn-strip button')
                .map((b) => b.textContent)
                .join('')
              clickDigit(number.length - (s ? 8 : 4))
              fill(Math.round(Number(number) / (s ? 1e8 : 1e4)))
            }
            if (g === 5) for (const x of String(data[4])) tap('.hn-pad button', Number(x))
            if (g === 6) {
              const [m, end, limit, want] = nums(job.prompt)
              for (let d = 0; d <= 9; d++) {
                const n = m * 10000 + d * 1000 + end
                if ((s ? n < limit : n > limit) && Math.round(n / 10000) === want) tap('.hn-pad button', d)
              }
            }
            if (g === 7) fill(s ? data[1] : data[2], s ? data[6] : data[7])
            if (g === 8 || g === 9) {
              const [x, y] = nums(job.prompt)
              if (g === 8) choose((s ? y - (y % 10) : y % 10) + ' 箱')
              fill(x * (y % 10), x * (y - (y % 10)), x * y)
            }
            if (g === 10) {
              const [a, b, c, d] = list('.hn-receipt span').flatMap((el) => nums(el.innerText))
              fill(s ? a / c : c / a)
              choose(['甲 ＜ 乙', '甲 ＝ 乙', '甲 ＞ 乙'][Math.sign(a * b - c * d) + 1])
            }
            if (g === 11) {
              const [a, b, c] = nums(job.prompt)
              const w = s ? (a * b) / c : b * c
              list('.hn-width button')
                .find((b) => b.textContent === w + ' 米')
                .click()
              fill(s ? a * b : a * c)
            }
            if (g === 12) {
              const [qty, price] = nums(job.prompt)
              list('.hn-width button')
                .find((b) => b.textContent.includes(s ? '估小' : '估大'))
                .click()
              fill(qty * 10 * (s ? Math.floor(price / 10) : Math.ceil(price / 10)))
            }
            if (g === 13) {
              const [a, b, c] = nums(job.prompt)
              for (let i = 0; i < b; i++) tap('.hn-tools button', 0)
              tap('.hn-tools button', 2)
              fill(s ? (a - c) / (b + 1) : a * (b + 1) + c)
            }
            if (g === 14) {
              const [a, b, c] = nums(job.prompt)
              fill(b / a, s ? b + a * c : (b / a) * c)
            }
            if (g === 15) {
              const [n, price, cut, fee] = nums(job.prompt)
              const cost = n * (price - cut) + (s ? fee : -fee)
              fill(cost, n * price - cost)
            }
            if (g === 16) {
              const [batch, bonus, n, price] = nums(job.prompt)
              const groups = Math.floor(n / (batch + s * bonus)),
                gifts = groups * bonus
              for (let i = 0; i < groups; i++) tap('.hn-tools button', 1)
              if (s) fill(n - gifts, (n - gifts) * price)
              else fill(n + gifts)
            }
            if (g === 17) {
              const [a, b, c, d] = nums(host.innerText)
              fill(Math.abs(b - d), Math.abs(b - d) / (c - a))
            }
            if (g === 18) {
              const [start, v, p, z] = nums(job.prompt)
              const t = s ? z - start - p : z / v
              fill(t, s ? v * t : start + p + t)
            }
            const message = check()
            verify(message === true, message)
            verify(
              host.scrollWidth <= host.clientWidth + 1,
              'width overflow ' + host.scrollWidth + ' / ' + host.clientWidth,
            )
            verify(
              document.querySelector('#atlas').scrollWidth <= document.querySelector('#atlas').clientWidth + 1,
              'dialog overflow',
            )
            if (list('input').length) {
              list('input')[0].value = ''
              verify(check() !== true, 'missing input')
            }
            count++
          }
      return count
    })
    console.log('PASS', width + 'px', count, 'numbers, calculation and modelling orders')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
