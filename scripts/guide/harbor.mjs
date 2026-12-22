// Build an independent guide with the PC screenshots inline, usable on an offline phone.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const check = process.argv.includes('--check')
const daily = process.argv.includes('--daily')
const sectionName = daily ? 'daily' : 'harbor'
const title = daily ? '今日闯关 · 星邮群岛' : '海河造城计划'
const subtitle = daily ? '8 座岛　/　31 关必做　/　1 关选做' : '7 种建筑　/　6 个布局目标　/　34 项自查'
const source = await readFile('docs/' + sectionName + '.md', 'utf8')
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const prose = (s) => escape(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
const figures = new Set()
const nav = [],
  html = []
let section = 0
for (const part of source.trim().split(/\n\n+/)) {
  const pic = part.match(/^!\[([^\]]+)\]\((images\/(?:harbor|daily)\/[\w-]+\.jpg)\)$/)
  if (pic) {
    const [, caption, path] = pic
    assert.ok(path.startsWith('images/' + sectionName + '/'))
    const bytes = await readFile('docs/' + path)
    assert.equal(bytes.readUInt16BE(0), 0xffd8)
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9)
    figures.add(path)
    if (!check)
      html.push(
        `<figure><button aria-label="放大${escape(caption)}"><img src="data:image/jpeg;base64,${bytes.toString('base64')}" alt="${escape(caption)}"></button><figcaption>${escape(caption)}</figcaption></figure>`,
      )
  } else if (part.startsWith('# ')) continue
  else if (part.startsWith('## ')) {
    const title = escape(part.slice(3))
    nav.push(`<a href="#s${++section}">${title}</a>`)
    html.push(`<h2 id="s${section}"><i>0${section}</i>${title}</h2>`)
  } else if (part.startsWith('| ')) {
    const rows = part.split('\n').filter((_, i) => i !== 1)
    html.push(
      '<table>' +
        rows
          .map((row, i) => {
            const tag = i ? 'td' : 'th'
            return (
              '<tr>' +
              row
                .split('|')
                .slice(1, -1)
                .map((s) => `<${tag}>${prose(s.trim())}</${tag}>`)
                .join('') +
              '</tr>'
            )
          })
          .join('') +
        '</table>',
    )
  } else if (part.startsWith('- '))
    html.push(
      '<ul>' +
        part
          .split('\n')
          .map((s) => '<li>' + prose(s.slice(2)) + '</li>')
          .join('') +
        '</ul>',
    )
  else html.push('<p>' + prose(part) + '</p>')
}
assert.equal(figures.size, daily ? 10 : 9)
assert.equal(section, 4)
if (!check) {
  await mkdir('分享', { recursive: true })
  await writeFile(
    daily ? '分享/今日闯关-星邮群岛图解.html' : '分享/海河造城计划-玩法与自查.html',
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${daily ? title : '海河造城计划 · 边建边学'}</title><style>
*{box-sizing:border-box}html{background:#edf6f3;color:#153b55;font:17px/1.82 "PingFang SC","Microsoft YaHei",sans-serif;scroll-padding-top:1rem}
body{max-width:830px;margin:0 auto;background:#fffef9}header{background:#103f5e;color:white;padding:40px 6% 28px}header b{color:#ffde68;font-size:14px;letter-spacing:.12em}h1{margin:3px 0;font-size:clamp(32px,6vw,52px)}nav{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}nav a{background:#225b70;color:#f2fcff;border-radius:9px;padding:5px 12px;text-decoration:none;font-size:14px}main{padding:6px 6% 46px}h2{font-size:clamp(21px,4vw,28px);display:flex;gap:12px;align-items:center;margin:36px 0 14px;line-height:1.4}i{font-style:normal;font-size:16px;background:#ffdb60;padding:6px 9px;border-radius:10px}strong{color:#096c6e}figure{margin:15px 0 32px}button{background:none;padding:0;border:none;cursor:zoom-in}figure button,img{display:block;width:100%}figure img{border-radius:14px}figcaption{color:#567280;font-size:14px;margin-top:8px;text-align:center}table{border-spacing:0;font-size:16px;line-height:1.6;width:100%}td,th{padding:12px 10px;text-align:left;vertical-align:top}th{background:#12596b;color:white}td{border-bottom:1px solid #cfdee0}tr:nth-child(even) td{background:#ecf6f3}td:first-child{min-width:5.2em;font-weight:bold}ul{padding-left:1.2em}li{margin:8px 0}dialog{padding:0;border:none;background:#133d53;overflow:auto;max-height:96vh;max-width:96vw}dialog::backdrop{background:#000b}dialog img{width:min(1600px,96vw);min-width:740px}dialog button{position:fixed;top:12px;right:16px;background:white;border-radius:24px;cursor:pointer;z-index:1;padding:10px 16px;color:#103e5b;font:inherit}
@media(max-width:520px){html{font-size:16px}th,td{font-size:14px;padding:9px 6px}main{padding-inline:4.5%}}
</style><header><b>海河数学奇幻岛　·　四年级上册</b><h1>${title}</h1>${subtitle}<nav>${nav.join('')}</nav></header>
<main>${html.join('')}</main><dialog><button>关闭大图</button><img alt=""></dialog>
<script>let d=document.querySelector("dialog");document.querySelectorAll("figure button").forEach(b=>b.onclick=()=>{const image=d.querySelector("img");image.src=b.firstChild.src;image.alt=b.firstChild.alt;d.showModal();d.scrollLeft=Math.max(0,(d.scrollWidth-d.clientWidth)/2)});d.onclick=()=>d.close()</script></html>`,
  )
}
console.log(sectionName, 'guide', figures.size, 'PC screenshots,', section, 'sections verified.')
