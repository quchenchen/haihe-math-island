// Independent answer key for the paper and the two transfers. No imported solution state.
const key = {
  f1a: [
    [1, 40000, 5],
    [2, 62000, 6],
    [0, 30500, 4],
  ],
  f1b: [
    [1, 3, 2, 0],
    [3, 2, 0, 1],
    [1, 3, 0, 2],
  ],
  f3a: [
    [0, 2, 0],
    [2, 0, 1],
    [1, 2, 2],
  ],
  f3b: [
    [1, 2, 1],
    [1, 0, 2],
    [0, 2, 1],
  ],
  f8: [
    [666666, 63],
    [555555, 56],
    [888888, 21],
  ],
  c1: [
    [1, 60000],
    [3, 60000000],
    [2, 600000],
  ],
  c2: [
    [2, 6480],
    [0, 585],
    [3, 15808],
  ],
  c5: [
    [2, 1000000],
    [1, 800000],
    [3, 600000],
  ],
  k1a: [
    [90, 980, 960, 3800],
    [200, 960, 860, 6800],
    [140, 1170, 1200, 6900],
  ],
  k1b: [
    [4200, 12090, 20280, 15600],
    [2400, 12300, 12180, 14000],
    [4500, 28160, 24160, 13600],
  ],
  k2a: [
    [152, 38, 532],
    [138, 92, 1058],
    [114, 171, 1824],
  ],
  k2b: [
    [318, 318, 3498],
    [408, 816, 8568],
    [1830, 610, 7930],
  ],
  k2c: [
    [735, 7350],
    [1304, 13040],
    [935, 9350],
  ],
  k2d: [
    [840, 168, 2520, 120, 90, 15, 2520],
    [1090, 436, 5450, 200, 25, 50, 5450],
    [544, 136, 1904, 84, 42, 14, 1904],
  ],
}

export async function solveNumbers(page, id, v) {
  const body = page.locator('#daily-body')
  const values = key[id][v].slice()
  const btns = body.locator('.dn-pick button')
  if (id === 'f1b') {
    for (const i of values) await body.locator('.dn-tray button').nth(i).click()
    return
  }
  if (id.startsWith('f3')) {
    for (const [i, ans] of values.entries()) await btns.nth(i * 3 + ans).click()
    return
  }
  if (id.startsWith('c') || id === 'f1a') await btns.nth(values.shift()).click()
  for (const [index, n] of values.entries()) await body.locator('input').nth(index).fill(String(n))
  if (id === 'f8') await body.locator('.dn-calc button').click()
  if (id.startsWith('k2')) {
    const shifts = id === 'k2d' ? [1, 1, 2] : [1]
    for (const [i, j] of shifts.entries()) await body.locator('.dn-shift').nth(i).locator('button').nth(j).click()
  }
}
