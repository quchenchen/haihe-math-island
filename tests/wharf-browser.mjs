import assert from 'node:assert/strict'

export async function checkWharf(page, photo = async () => {}) {
  const press = (name, scope = '#atlas') =>
    page
      .locator(scope + ' [data-do="' + name + '"]')
      .first()
      .tap()
  const tap = (selector, i = 0) =>
    page
      .locator('#task-body ' + selector)
      .nth(i)
      .tap()
  const fill = async (values) => {
    for (const [i, v] of values.entries()) await page.locator('#task-body input').nth(i).fill(String(v))
  }
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('haihe-island.save.v1')).adventure)
  const before = await save()
  await press('map', '#island')
  await press('wharf')
  await photo('wharf')
  for (const id of [0, 1, 2, 4, 5, 3]) {
    await press('play-' + id)
    await photo('game' + id)
    assert(await page.locator('#atlas').evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
    await press('check')
    await page.waitForSelector('#task-message.oops')
    assert.equal((await save()).wharf.clears[id], 0)
    await press('redo')
    if (id === 0) {
      await tap('.lookout-tools button')
      await tap('.lookout-tools button', 1)
      const masks = '000100111' + '000001111' + '001111100'
      for (let i = 0; i < masks.length; i++) if (masks[i] === '1') await tap('.lookout-cells button', i)
    } else if (id === 1) {
      for (const pos of [2, 6, 9, 10, 11, 12, 14, 16, 17, 18, 19, 22]) await tap('.mirror-board button', pos)
      await tap('.mirror-actions button')
      await tap('.mirror-actions button')
    } else if (id === 2) {
      for (const pair of [
        [0, 2],
        [1, 4],
        [3, 5],
      ]) {
        for (const i of pair) await tap('[data-face="' + i + '"]')
        await tap('[data-bake]')
      }
    } else if (id === 3) {
      for (let i = 0; i < 55; i++) {
        if (i === 35) await tap('.window-tools button', 1)
        await tap('.window-pane button', i)
      }
      await fill([45])
      await photo('coloured')
    } else if (id === 4) {
      await tap('.task-options button', 2)
      await fill([100, 12, 2488])
    } else {
      await tap('.cable-bridge button', 31)
      await fill([3, 7])
    }
    await press('check')
    const info = await save()
    assert.equal(info.wharf.clears[id], 1, await page.locator('#atlas').innerText())
    assert.deepEqual(info.marks, before.marks)
    console.log('PASS wharf', id, await page.locator('#atlas h2').innerText())
    if (id !== 3) await press('wharf')
    else await press('close')
  }
  const after = await save()
  assert.deepEqual(after.wharf.clears, [1, 1, 1, 1, 1, 1])
  assert.equal(after.wharf.tiles.length, 100)
  assert.equal(after.wharf.tiles.filter((c) => c === 1).length, 35)
  assert.equal(after.wharf.tiles.filter((c) => c === 2).length, 20)
  await photo('gallery')
}
