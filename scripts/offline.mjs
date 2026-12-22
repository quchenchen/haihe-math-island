import { readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const files = ['index.html', 'gull.svg', 'helm.svg', ...(await readdir('dist/assets')).map((f) => 'assets/' + f)]
const hash = createHash('sha256')
for (const f of files) hash.update(await readFile('dist/' + f))
const id = hash.digest('hex').slice(0, 15)
const sw = `
const PREFIX='haihe-island-' + self.registration.scope + '-'
const VERSION=PREFIX+'${id}'
const files=${JSON.stringify(files)}
const urls = files.map(file=>new URL(file, self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(VERSION)
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys()) if(name.startsWith(PREFIX)&&name!==VERSION)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return
  const url=new URL(e.request.url)
  url.search=''
  if(url.href===self.registration.scope)url.pathname+='index.html'
  if(!urls.includes(url.href))return
  e.respondWith(caches.open(VERSION).then(async c=>(await c.match(url.href))||fetch(e.request)))
})
`
await writeFile('dist/sw.js', sw)
const licenses = await Promise.all(
  ['three', 'lucide', '@noble/hashes'].map(
    async (n) => n + '\n' + (await readFile('node_modules/' + n + '/LICENSE', 'utf8')),
  ),
)
licenses.unshift(await readFile('LICENSE', 'utf8'))
await writeFile('dist/licenses.txt', licenses.join('\n\n'))

// The standalone edition can be copied and opened directly without a server.
const standaloneName = '海河数学奇幻岛-单机版.html'
const text = (f) => readFile('dist/' + f, 'utf8')
const css = await text(files.find((f) => f.endsWith('.css')))
const js = await text(files.find((f) => f.endsWith('.js')))
let html = (await text('index.html'))
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script></body>')
for (const svg of ['gull.svg', 'helm.svg']) {
  const uri = 'data:image/svg+xml;base64,' + (await readFile('dist/' + svg)).toString('base64')
  html = html.replaceAll('./' + svg, uri)
}
await writeFile(standaloneName, html + '\n<!--\n' + licenses.join('\n') + '\n-->\n')
