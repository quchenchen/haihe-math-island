import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chapters, makeEntries } from './data.mjs'
const directory = 'docs/guide'
const imagePath = '../images/guide/'
const figure = (n, alt, w = 392) =>
  '<p align="center"><img src="' + imagePath + n + '.jpg" width="' + w + '" alt="' + alt + '"></p>'
const sectionLink = (item) => '[' + item.title + '](#t' + item.number + ')'
const more = (label, body) => '<details>\n<summary>' + label + '</summary>\n\n' + body + '\n\n</details>'
const covers = [
  'station-1',
  'station-2',
  'station-3',
  'station-4',
  'station-5',
  'station-6',
  'quests',
  'wharf',
  'log',
  'dispatch-review',
  'race-start',
]
const links = (i) =>
  '[图解总目录](README.md) · [项目首页](../../README.md)' +
  (i > 0 ? ' · [上一章](./' + chapters[i - 1].path + ')' : '') +
  (i + 1 < chapters.length ? ' · [下一章](./' + chapters[i + 1].path + ')' : '')
function chapterText(c, i, list) {
  const lines = ['# ' + c.title + ' · ' + c.unit, links(i).trim(), c.intro]
  if (i < 6) {
    lines.push(
      '**从地图进入「' +
        c.title +
        '」**，先找到题型，再选「动手试」「找错处」或「独立挑战」。这里按第一次玩的数据配图，重玩时看清屏幕上的新条件。',
    )
    lines.push(
      '| 题型 | 动手试 | 找错处 | 独立挑战 |\n| --- | --- | --- | --- |\n' +
        list
          .filter((e) => e.group && Number(e.number) % 3 === 1)
          .map(
            (e) =>
              '| ' +
              e.group +
              ' | ' +
              list
                .filter((x) => x.group === e.group)
                .map(sectionLink)
                .join(' | ') +
              ' |',
          )
          .join('\n'),
    )
  } else lines.push(list.map((e) => '- ' + sectionLink(e)).join('\n'))
  if (i === 9)
    lines.push(
      more(
        '派船成功后，在哪里看三站的比较过程？',
        figure(covers[i], '选择码头后，通关页显示三站客流的变化') +
          '\n\n点「回看思路」，可以逐站查看刚才这道题的算式。',
      ),
    )
  else lines.push(figure(covers[i], c.title + '的' + (i === 10 ? '追星赛起跑说明' : '入口和选项'), 332))
  if (i === 6)
    lines.push(
      more(
        '六灯点亮后怎样找到老船长？',
        figure('lights', '六站点灯后解锁最后一项支线') +
          '\n\n点「去宝岛」，过桥去找宝箱旁的老船长。\n\n' +
          figure('vault', '星灯宝岛的宝箱和老船长', 700),
      ),
    )
  for (const x of list) {
    const n = x.number
    lines.push(
      '<a name="t' + n + '"></a>\n\n## ' + n + '　' + x.title,
      '**' + x.route + '**',
      x.prompt,
      figure(n, x.title + ' · ' + x.name, i === 8 || n === '109' || n === '110' ? 335 : 408),
      '**动手试试**　' + x.action,
      '**先观察**　' + x.observe,
      more('看做法和检查 · ' + x.name, x.solve + '\n\n**自己检查**　' + x.check),
      more('换个例子想一想', x.example + '\n\n**再想一步**　' + x.reflect),
      '[回到本章目录](#top) · [查看全部图解](README.md)',
    )
  }
  lines.push('---', links(i).trim())
  return '<a name="top"></a>\n\n' + lines.join('\n\n') + '\n'
}
function indexText(items) {
  const lines = [
    '# 海河数学奇幻岛 · 110 项玩法图解',
    '[回到项目首页](../../README.md) · [第一次登岛，跟着图片玩一遍](first-steps.md)',
    '先按站点找题，再点题名直达对应的截图。每张图下都有操作方法和一个观察问题。想自己试的时候，可以先把做法、验算和例题折起来。',
    '编号只用来查图，游戏里按任务名称选关。图中使用第一次玩的题面，部分画面已经做了一两步，重玩时请以自己的题目为准。',
  ]
  for (const [i, c] of chapters.entries()) {
    const rows = items.filter((x) => x.ch === i)
    const jump = (x) => '[' + x.number + ' ' + x.title + '](./' + c.path + '#t' + x.number + ')'
    lines.push('## [' + c.title + '](./' + c.path + ') · ' + c.unit)
    if (i < 6) {
      const groups = [...new Set(rows.map((x) => x.group))]
      lines.push(
        groups
          .map(
            (g) =>
              '- **' +
              g +
              '**　' +
              rows
                .filter((x) => x.group === g)
                .map(jump)
                .join(' · '),
          )
          .join('\n'),
      )
    } else lines.push(rows.map((x) => '- ' + jump(x)).join('\n'))
  }
  return lines.join('\n\n') + '\n'
}
const items = await makeEntries()
assert.equal(items.length, 110)
const check = process.argv.includes('--check')
const write = async (file, data) => {
  const path = directory + '/' + file
  if (check) assert((await readFile(path, 'utf8')) === data, '请用 npm run guide 刷新 ' + path)
  else await writeFile(path, data)
}
await mkdir(directory, { recursive: true })
const images = new Set()
for (const e of items) {
  const bytes = await readFile('docs/images/guide/' + e.number + '.jpg')
  assert.equal(bytes.readUInt16BE(0), 0xffd8)
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9)
  const base = bytes.toString('base64')
  assert(!images.has(base), 'Duplicate screenshot for ' + e.number)
  images.add(base)
  if (!check) e.image = 'data:image/jpeg;base64,' + base
}
for (const [i, c] of chapters.entries())
  await write(
    c.path,
    chapterText(
      c,
      i,
      items.filter((x) => x.ch === i),
    ),
  )
await write('README.md', indexText(items))
if (!check && !process.argv.includes('--markdown-only')) {
  const template = await readFile('scripts/guide/reader.html', 'utf8')
  assert.equal(template.split('/*GUIDE_DATA*/').length, 2)
  await writeFile(
    '海河数学奇幻岛-图解手册.html',
    template.replace('/*GUIDE_DATA*/', () => JSON.stringify(items).replaceAll('<', '\\u003c')),
  )
}
console.log(
  check
    ? '110 illustrations and 11 matching chapters verified.'
    : 'Generated 11 illustrated chapters and a linked index.',
)
