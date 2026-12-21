import { randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { entryJS, escapeHTML, landing } from './share-entry.mjs'

const build = fileURLToPath(new URL('../dist/', import.meta.url))
const lifetime = 7 * 24 * 3600
const sw = `self.addEventListener('install', e => e.waitUntil(self.skipWaiting()))
self.addEventListener('activate', e => e.waitUntil((async () => {
  const prefix = 'haihe-island-' + self.registration.scope + '-'
  for (const key of await caches.keys()) if (key.startsWith(prefix)) await caches.delete(key)
  await self.registration.unregister()
})()))`

function normalize(input) {
  if (typeof input !== 'string') return ''
  const code = input.normalize('NFKC').trim()
  return /^[a-z0-9_-]{6,64}$/i.test(code) ? code.toUpperCase() : ''
}

async function inviteCode(env, stateDir) {
  let value = env.PLAY_CODE
  if (value === undefined) {
    await mkdir(stateDir, { recursive: true, mode: 0o700 })
    const path = join(stateDir, 'invite.txt')
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
    const fresh = Array.from(randomBytes(16), (b) => alphabet[b & 31])
      .join('')
      .match(/.{4}/g)
      .join('-')
    try {
      await writeFile(path, fresh + '\n', { flag: 'wx', mode: 0o600 })
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
    value = await readFile(path, 'utf8')
  }
  const code = normalize(value)
  if (!code) throw Error('请检查 PLAY_CODE 或 invite.txt。邀请码应为 6 到 64 位英文字母、数字、下划线或短横线。')
  return code
}

async function qrFile(path) {
  if (!/\.jpe?g$|\.png$/i.test(path)) throw Error('WECHAT_QR 只支持本地 PNG 或 JPEG 文件。')
  const info = await stat(path)
  if (!info.isFile() || info.size > 3 * 1024 * 1024) throw Error('请提供不超过 3 MB 的二维码图片。')
  const data = await readFile(path)
  if (data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return ['image/png', data]
  if (data.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return ['image/jpeg', data]
  throw Error('WECHAT_QR 文件内容应为 PNG 或 JPEG 图片。')
}

async function pages(dist, env) {
  const root = await realpath(dist)
  const read = async (name) => {
    const full = await realpath(join(root, name))
    if (!full.startsWith(root + sep)) throw Error('构建文件不在 dist 目录内。')
    return readFile(full, 'utf8')
  }
  const assets = new Map()
  const exposed = new Map([
    ['/gull.svg', ['image/svg+xml', await read('gull.svg')]],
    ['/helm.svg', ['image/svg+xml', await read('helm.svg')]],
    ['/sw.js', ['text/javascript', sw]],
    ['/invite.js', ['text/javascript', entryJS]],
  ])
  if (env.WECHAT_QR) exposed.set('/wechat-qr', await qrFile(env.WECHAT_QR))
  const name = env.WECHAT_NAME?.trim() || ''
  const keyword = name || env.WECHAT_QR ? env.WECHAT_KEYWORD?.trim() || '' : ''
  const keywordAttr = keyword ? ' data-keyword="' + escapeHTML(keyword) + '"' : ''
  const gate = landing(name, !!env.WECHAT_QR, keyword)
  const game = (await read('index.html')).replace(
    '<head>',
    () => `<head>
    <meta name="haihe-share" content="1">
    <meta name="haihe-wechat" content="${escapeHTML(name)}" data-qr="${env.WECHAT_QR ? 1 : 0}"${keywordAttr}>
    <script src="/invite.js"></script>`,
  )
  // Only the assets actually referenced by this build are served. The URL never becomes a file path.
  for (const [, name] of game.matchAll(/(?:src|href)=["']\.\/(assets\/[A-Za-z0-9_-]+\.(?:js|css))["']/g)) {
    const js = extname(name) === '.js'
    let body = await read(name)
    if (js)
      body = body.replace(/navigator\.serviceWorker\.register\(\s*["']\.\/sw\.js["']\s*\)/g, 'Promise.resolve()')
    assets.set('/' + name, [js ? 'text/javascript' : 'text/css', body])
  }
  if (![...assets.keys()].some((k) => k.endsWith('.js'))) throw Error('没有发现游戏入口，请先运行 npm run build。')
  assets.set('/licenses.txt', ['text/plain', await read('licenses.txt')])
  return { assets, exposed, gate, game, keyword }
}

function parseURL(value) {
  const u = new URL(value)
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.href !== u.origin + '/') {
    throw Error('请将 PUBLIC_URL 设为独立站点的根地址，不带路径、参数或片段。')
  }
  return u
}

function boundedSet(map, key, value) {
  if (!map.has(key) && map.size >= 8192) map.delete(map.keys().next().value)
  map.set(key, value)
}

export async function startShare({
  env = process.env,
  dist = build,
  stateDir = join(homedir(), '.haihe-share'),
  now = Date.now,
} = {}) {
  const host = env.HOST || '127.0.0.1'
  const port = Number(env.PORT || '4207')
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('PORT 超出可用端口范围。')
  const external = env.PUBLIC_URL ? parseURL(env.PUBLIC_URL) : null
  const secure = external?.protocol === 'https:'
  const cookie = secure ? '__Host-haihe_invite' : 'haihe_invite'
  const { assets, exposed, gate, game, keyword } = await pages(dist, env)
  const code = await inviteCode(env, stateDir)
  const expected = Buffer.from(code)
  const sessions = new Map()
  const failures = new Map()

  function authenticated(req) {
    const part = req.headers.cookie
      ?.split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith(cookie + '='))
    if (!part) return false
    const token = part.slice(cookie.length + 1)
    if (sessions.get(token) > now()) return true
    sessions.delete(token)
    return false
  }

  async function validate(req, res, send) {
    const origin = external?.origin || 'http://' + req.headers.host
    if ((req.headers.origin && req.headers.origin !== origin) || req.headers['sec-fetch-site'] === 'cross-site')
      return send(403)
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return send(415)
    const ip = req.socket.remoteAddress
    if (Number(req.headers['content-length']) > 1024) {
      req.resume()
      return send(413)
    }
    let bytes = 0
    const chunks = []
    for await (const chunk of req) {
      bytes += chunk.length
      if (bytes > 1024) return send(413)
      chunks.push(chunk)
    }
    const stamp = now()
    const last = failures.get(ip)
    if (last?.until > stamp && last.count >= 6) {
      res.setHeader('Retry-After', Math.ceil((last.until - stamp) / 1000))
      return send(429)
    }
    let input
    try {
      input = JSON.parse(Buffer.concat(chunks).toString())?.code
    } catch {
      return send(400)
    }
    const actual = Buffer.from(normalize(input))
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      const record = last?.until > stamp ? last : { count: 0, until: stamp + 60000 }
      record.count++
      boundedSet(failures, ip, record)
      return send(401)
    }
    failures.delete(ip)
    const token = randomBytes(32).toString('base64url')
    boundedSet(sessions, token, stamp + lifetime * 1000)
    res.setHeader(
      'Set-Cookie',
      cookie + '=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + lifetime + (secure ? '; Secure' : ''),
    )
    send(204)
  }

  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    const path = req.url.split('?')[0]
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Vary', 'Cookie')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    )
    function send(status, mime = 'text/plain', body = '') {
      if (status !== 204) {
        res.setHeader('Content-Type', mime + (mime.startsWith('text/') ? '; charset=utf-8' : ''))
        res.setHeader('Content-Length', Buffer.byteLength(body))
      }
      res.writeHead(status)
      res.end(req.method === 'HEAD' ? undefined : body)
    }
    try {
      if (path === '/invite' && req.method === 'POST') return await validate(req, res, send)
      if (!['GET', 'HEAD'].includes(req.method)) return send(405)
      if (exposed.has(path)) return send(200, ...exposed.get(path))
      const ok = authenticated(req)
      if (path === '/session') return send(ok ? 204 : 401)
      if (path === '/' || path === '/index.html') return send(200, 'text/html', ok ? game : gate)
      if (!assets.has(path)) return send(404)
      if (!ok) return send(401)
      send(200, ...assets.get(path))
    } catch {
      if (!res.headersSent && !res.destroyed) send(400)
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, resolve)
  })
  const address = ['0.0.0.0', '::'].includes(host) ? '127.0.0.1' : host.includes(':') ? '[' + host + ']' : host
  const url = 'http://' + address + ':' + server.address().port + '/'
  const publicURL = external?.href || url
  const invitation = publicURL + '#invite=' + encodeURIComponent(code)
  const message = [
    external?.protocol === 'https:'
      ? '分享服务已启动。请确认公网域名可用后再发布。'
      : '仅供测试。本机或局域网地址不可直接发给公众号读者。',
    '家长入口  ' + publicURL,
    '菜单直达链接  ' + invitation,
    '',
    '新读者 · 被关注回复文案',
    '欢迎来海河数学奇幻岛！点下面的邀请，带孩子来海河开第一趟船吧。',
    invitation,
    '如果链接没有自动登岛，请打开 ' +
      publicURL +
      ' 并输入 ' +
      code +
      '。' +
      (keyword ? '以后发送「' + keyword + '」可以找回入口。' : ''),
    '',
    keyword ? '关键词「' + keyword + '」自动回复文案' : '关键词「海河」自动回复文案（示例，需在公众号后台自行设置）',
    '欢迎来海河数学奇幻岛！点开邀请就能登岛 👇',
    invitation,
    '如果没有自动登岛，请打开 ' + publicURL + ' 并输入邀请码 ' + code,
  ].join('\n')
  return { server, url, publicURL, invitation, message }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { message } = await startShare()
    console.log(message)
    console.log('\n请保持窗口开启。按 Control + C 停止分享。')
  } catch (error) {
    console.error(
      '启动失败。' + (error.code === 'ENOENT' ? '请先运行 npm run build 并检查二维码路径。' : error.message),
    )
    process.exitCode = 1
  }
}
