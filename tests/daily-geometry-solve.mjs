// Stand-alone solutions use UI inputs only. No call to the puzzles' own checkers.
export async function solveGeometry(page, id, v = 0) {
  const box = page.locator('#daily-body')
  const key = async (label) => box.getByRole('button', { name: label, exact: true }).click()
  const fill = async (...nums) => {
    for (const [i, n] of nums.entries()) await box.locator('.task-input input').nth(i).fill(String(n))
  }
  const option = (group, index) => box.locator('.task-options').nth(group).locator('button').nth(index).click()
  const choose = async (...items) => {
    for (const [i, item] of items.entries()) await box.locator('select').nth(i).selectOption({ label: item })
  }
  const move = (n) =>
    box.locator('input[type=range]').evaluate((el, value) => {
      el.value = String(value)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, n)

  switch (id) {
    case 'f2':
      await fill(
        ...[
          [180, 90, 45, 2, 4],
          [90, 180, 360, 4, 8],
          [90, 45, 90, 2, 4],
        ][v],
      )
      await choose(
        ...[
          ['平角', '直角', '锐角'],
          ['直角', '平角', '周角'],
          ['直角', '锐角', '直角'],
        ][v],
      )
      break
    case 'f6':
      for (const name of ['甲丙', '甲乙丙丁', '丁乙'][v]) await key('边' + name)
      await option(0, v === 1 ? 2 : 1)
      await option(1, v === 1 ? 2 : 1)
      break
    case 'f9': {
      const corners = [
        [
          [1, 5],
          [1, 9],
          [1, 4],
          [1, 7],
          [1, 7],
          [2, 8],
          [3, 8],
          [3, 9],
          [3, 7],
          [3, 8],
          [4, 9],
          [4, 8],
        ],
        [
          [1, 6],
          [1, 7],
          [1, 5],
          [1, 6],
          [2, 7],
          [2, 6],
        ],
        [
          [1, 6],
          [1, 10],
          [1, 7],
          [1, 5],
          [1, 6],
          [1, 8],
          [2, 7],
          [2, 6],
          [2, 9],
          [2, 9],
          [3, 10],
          [4, 9],
          [4, 10],
          [5, 10],
          [5, 9],
          [5, 10],
          [6, 10],
        ],
      ][v]
      for (const [a, b] of corners) {
        await key('格点 ' + a)
        await key('格点 ' + b)
      }
      await fill([12, 6, 17][v])
      break
    }
    case 'f10':
      await option(0, 0)
      await fill([64, 86, 66][v])
      break
    case 'c3':
      for (const hour of [
        [10, 3],
        [9, 2],
        [10, 5],
      ][v])
        await key('钟面 ' + hour + ' 点')
      await option(0, [1, 0, 3][v])
      break
    case 'c4':
      if (v === 0) await option(0, 0)
      else await fill(...(v === 1 ? [38, 38] : [58, 32]))
      break
    case 'c6':
      await key('沿虚线剪开')
      await fill([8, 12, 13][v])
      await option(0, [3, 0, 1][v])
      break
    case 'd1':
      await fill([50, 65, 120][v])
      await move([140, 155, 75][v])
      break
    case 'd2':
      await choose(...(v === 1 ? ['民主路', '文明路'] : ['团结路', '富强路']))
      await move([125, 62, 173][v])
      break
    default:
      throw new Error('Unknown geometry puzzle ' + id)
  }
}
