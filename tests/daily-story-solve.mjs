// Fixed expected answers are deliberately independent from the puzzle factories.
// Choose path 1 to exercise the alternative strategy on the book and cinema tasks.
export async function solveStory(page, id, v, path = 0) {
  const root = page.locator('#daily-body')
  const press = (sel, n) =>
    root
      .locator(sel + ' button')
      .nth(n)
      .click()
  const fill = async (values) => {
    const fields = root.locator('input:visible')
    if ((await fields.count()) !== values.length) throw Error('Unexpected field count for ' + id + '/' + v)
    for (const [i, value] of values.entries()) await fields.nth(i).fill(String(value))
  }
  switch (id) {
    case 'f4':
      for (const index of [
        [3, 1],
        [0, 3],
        [1, 0],
      ][v])
        await press('.ds-letters', index)
      break
    case 'f5':
      await press('.ds-pick', path)
      await fill(
        path
          ? [
              [600, 500, 100],
              [1190, 945, 245],
              [1386, 1134, 252],
            ][v]
          : [
              [25, 100],
              [49, 245],
              [36, 252],
            ][v],
      )
      break
    case 'f7':
      await press('.ds-mice', [2, 0, 1][v])
      await fill(
        [
          [4998, 1002],
          [4608, 392],
          [4576, 124],
        ][v],
      )
      break
    case 'w1':
      await press('.ds-pick', 0)
      await fill(
        [
          [664, 83],
          [680, 68],
          [774, 129],
        ][v],
      )
      break
    case 'w2':
      await fill(
        [
          [1155, 2034, 3189],
          [1308, 1500, 2808],
          [1620, 1380, 3000],
        ][v],
      )
      await press('.ds-pick:last-child', v === 1 ? 1 : 0)
      break
    case 'w3':
      await press('.ds-pick', 1)
      await fill(
        [
          [150, 3, 50],
          [252, 4, 63],
          [240, 3, 80],
        ][v],
      )
      break
    case 'w4a':
      for (const index of [
        [0, 3],
        [3, 0],
        [2, 1],
      ][v])
        await press('.ds-chart', index)
      await fill(
        [
          [5, 25],
          [10, 60],
          [4, 20],
        ][v],
      )
      break
    case 'w4b':
      for (const index of [
        [2, 1, 1, 1, 1],
        [2, 1],
        [1, 1, 1, 1],
      ][v])
        await press('.ds-stamps', index)
      await fill(
        [
          [6840, 6750],
          [4840, 4875],
          [3420, 3420],
        ][v],
      )
      await press('.ds-pick', [1, 0, 2][v])
      break
    case 'extra':
      await press('.ds-pick', path)
      await fill(
        path
          ? [
              [6, 180, 36, 1320],
              [5, 180, 30, 1368],
              [5, 200, 25, 1360],
            ][v]
          : [
              [6, 200, 40, 1320],
              [5, 192, 32, 1368],
              [5, 232, 29, 1360],
            ][v],
      )
      break
    default:
      throw Error('Unknown story puzzle ' + id)
  }
}
