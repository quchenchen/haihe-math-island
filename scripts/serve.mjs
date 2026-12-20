import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFile, writeFile } from 'node:fs/promises'
import QRCode from 'qrcode'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

const ip = Object.entries(networkInterfaces())
  .filter(([name]) => /^(en|wl|eth)/.test(name))
  .flatMap(([, info]) => info || [])
  .find(
    (x) => x.family === 'IPv4' && !x.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address),
  )?.address
const port = Number(process.env.PORT || 4197)
const local = 'http://127.0.0.1:' + port + '/'
const home = ip ? 'http://' + ip + ':' + port + '/' : local
const out = fileURLToPath(new URL('../dist/', import.meta.url))
const allowed = new Set(['index.html', 'gull.svg', 'helm.svg', 'sw.js', 'licenses.txt'])
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', txt: 'text/plain' }
const servers = []
function host(address) {
  return new Promise((resolve, reject) => {
    const server = createServer(async (req, res) => {
      const target = req.url.split('?')[0]
      const filename = target === '/' ? 'index.html' : target.slice(1)
      if (
        (!allowed.has(filename) && !/^assets\/[A-Za-z0-9_-]*\.(js|css)$/.test(filename)) ||
        !['GET', 'HEAD'].includes(req.method)
      ) {
        res.writeHead(404)
        res.end()
        return
      }
      try {
        const data = await readFile(out + filename)
        res.writeHead(200, {
          'Content-Type': mime[filename.split('.').at(-1)] + '; charset=UTF-8',
          'Content-Length': data.length,
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end(req.method === 'GET' ? data : undefined)
      } catch {
        res.writeHead(404)
        res.end()
      }
    })
    servers.push(server)
    server.once('error', reject)
    server.listen(port, address, resolve)
  })
}
try {
  await host('127.0.0.1')
  if (ip) await host(ip)
} catch (e) {
  for (const s of servers) s.close()
  if (e.code !== 'EADDRINUSE') throw e
  const check = await fetch(local).catch(() => null)
  if (!check || !(await check.text()).includes('海河数学奇幻岛')) throw Error('端口被占用，请设置 PORT 后再试。')
  console.log('游戏已运行。')
}
console.log('本机打开  ' + local)
if (ip) {
  const qr = fileURLToPath(new URL('../手机扫码试玩.png', import.meta.url))
  await writeFile(
    qr,
    await QRCode.toBuffer(home, { width: 300, margin: 3, color: { dark: '#123f56', light: '#ffffff' } }),
  )
  console.log('同一 Wi-Fi 下的手机打开  ' + home + '\n扫码图片  ' + qr)
} else console.log('未检测到可用的家庭局域网地址，当前仅限本机。')
if (process.argv.includes('--open') && process.platform === 'darwin') spawn('open', [local], { stdio: 'ignore' })
if (servers.some((s) => s.listening)) console.log('保持窗口开启。按 Control + C 停止游戏服务。')
