import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'

const pages = [
  'README.md',
  'docs/sharing.md',
  'docs/harbor.md',
  ...readdirSync('docs/guide')
    .filter((file) => file.endsWith('.md'))
    .map((file) => 'docs/guide/' + file),
]
const contents = new Map(pages.map((file) => [resolve(file), readFileSync(file, 'utf8')]))

test('首页、新手教程和图解页的相对链接、插图与锚点可用', () => {
  const targets = new Set<string>()
  for (const [page, markdown] of contents) {
    for (const [, url] of markdown.matchAll(/(?:\]\(|src=")([^\s)"]+)/g)) {
      if (/^(?:https?:|mailto:)/.test(url)) continue
      const [file, anchor] = decodeURI(url).split('#')
      const path = file ? resolve(dirname(page), file) : page
      const message = page + ' → ' + url
      assert.ok(existsSync(path), message)
      targets.add(path)
      if (anchor) {
        const text = contents.get(path)
        assert.ok(text?.includes('<a name="' + anchor + '"></a>') || text?.includes('## ' + anchor + '\n'), message)
      }
    }
  }
  for (const file of readdirSync('docs/images/guide').filter((f) => f.endsWith('.jpg'))) {
    assert.ok(targets.has(resolve('docs/images/guide', file)), '没有引用图片 ' + file)
  }
})

test('目录中的每个编号都指向同名任务及其专属截图', () => {
  const index = contents.get(resolve('docs/guide/README.md'))!
  const links = [...index.matchAll(/\[(\d{3}) ([^\]]+)\]\(([^#)]+)#t(\d{3})\)/g)]
  assert.equal(links.length, 110)
  for (const [i, [, number, title, file, anchor]] of links.entries()) {
    assert.equal(number, String(i + 1).padStart(3, '0'))
    assert.equal(anchor, number)
    const chapter = contents.get(resolve('docs/guide', file))!
    const section = chapter.split('<a name="t' + number + '"></a>')[1].split('<a name=')[0]
    assert.ok(section.trimStart().startsWith('## ' + number + '　' + title + '\n'), title)
    assert.ok(section.includes('src="../images/guide/' + number + '.jpg"'), title)
  }
})
