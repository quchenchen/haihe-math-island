import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startShare } from '../scripts/share-server.mjs'

const example = 'TEST-ONLY-5432'
async function sandbox(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), 'haihe-test-'))
  const dist = join(root, 'dist')
  const stateDir = join(root, 'private')
  const servers = new Set<import('node:http').Server>()
  t.after(async () => {
    for (const server of servers) {
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
    await rm(root, { recursive: true, force: true })
  })
  await mkdir(join(dist, 'assets'), { recursive: true })
  const files = {
    'index.html':
      '<head><script src="./assets/app-1.js"></script><link href="./assets/game.css"></head><div id="game"></div>',
    'assets/app-1.js': 'const gameMarker=123; navigator.serviceWorker.register("./sw.js").catch(()=>{});',
    'assets/game.css': 'body {color:red}',
    'assets/unlisted.js': 'private',
    'licenses.txt': 'license',
    'gull.svg': '<svg/>',
    'helm.svg': '<svg/>',
    'sw.js': 'game-cache',
    '.env': 'private',
  }
  for (const [name, contents] of Object.entries(files)) await writeFile(join(dist, name), contents)
  let time = Date.now()
  const start = async (settings: Record<string, string | undefined> = {}) => {
    const started = await startShare({
      dist,
      stateDir,
      env: { PORT: '0', PLAY_CODE: example, ...settings },
      now: () => time,
    })
    servers.add(started.server)
    const get = (path: string, init: RequestInit = {}) => fetch(started.url + path, init)
    const post = (code: unknown = example, extra: Record<string, string> = {}) =>
      get('invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...extra },
        body: JSON.stringify({ code }),
      })
    return { ...started, get, post }
  }
  return {
    start,
    stateDir,
    root,
    advance: (seconds: number) => {
      time += seconds * 1000
    },
  }
}

test('匿名访问只能看到家长入口，公开脚本没有邀请码，游戏资源和私有文件均受保护', async (t) => {
  const { start } = await sandbox(t)
  const { get, post, url } = await start()
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
  for (const path of ['', 'index.html', '?invite=' + example]) {
    const result = await get(path)
    assert.equal(result.status, 200)
    const html = await result.text()
    assert.match(html, /家长入口/)
    assert.doesNotMatch(html, /gameMarker|id="game"|assets\/|<details>|CozeAI|\/wechat-qr/)
    assert(!html.includes(example))
    assert.match(result.headers.get('cache-control')!, /no-store/)
    assert.match(result.headers.get('content-security-policy')!, /worker-src 'none'/)
  }
  const browserScript = await (await get('invite.js')).text()
  assert(!browserScript.includes(example))
  assert.match(browserScript, /history.replaceState/)
  assert.match(browserScript, /method:\s*'POST'/)
  for (const path of ['assets/app-1.js', 'assets/game.css', 'licenses.txt', 'session']) {
    const response = await get(path)
    assert.equal(response.status, 401)
    assert.equal(await response.text(), '')
  }
  assert.equal((await get('assets/app-1.js', { method: 'HEAD' })).status, 401)
  const worker = await (await get('sw.js')).text()
  assert.match(worker, /unregister/)
  assert.doesNotMatch(worker, /game-cache|addAll|respondWith/)
  assert.equal((await get('invite')).status, 404)
  assert.equal((await get('', { method: 'POST' })).status, 405)
  assert.equal((await post(example, { Origin: 'https://different.example' })).status, 403)
  assert.equal((await post(example, { 'Sec-Fetch-Site': 'cross-site' })).status, 403)
  assert.equal((await post(example, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await post('X'.repeat(2000))).status, 413)
  assert.equal(
    (await get('invite', { method: 'POST', body: '{', headers: { 'Content-Type': 'application/json' } })).status,
    400,
  )
})

test('有效邀请发放限时 HttpOnly 会话，游戏副本禁用离线注册，重启需再次验证', async (t) => {
  const { start, advance } = await sandbox(t)
  const { get, post, url } = await start()
  const reply = await post('  ' + example.toLowerCase() + ' ', { Origin: new URL(url).origin })
  assert.equal(reply.status, 204)
  const issued = reply.headers.get('set-cookie')!
  assert.match(issued, /HttpOnly; SameSite=Lax; Max-Age=604800/)
  assert(!issued.includes(example))
  const headers = { cookie: 'other=foo; ' + issued.split(';')[0] }
  assert.equal((await get('session', { method: 'HEAD', headers })).status, 204)
  assert.equal((await get('session', { headers: { cookie: 'haihe_invite=forged' } })).status, 401)
  const html = await (await get('', { headers })).text()
  assert.match(html, /id="game"/)
  assert.match(html, /<meta name="haihe-share" content="1">/)
  assert.match(html, /<meta name="haihe-wechat" content="" data-qr="0">/)
  assert.match(html, /src="\/invite.js"/)
  const js = await (await get('assets/app-1.js?v=123', { headers })).text()
  assert.match(js, /gameMarker/)
  assert.doesNotMatch(js, /serviceWorker.register/)
  assert.equal((await get('assets/game.css', { headers })).status, 200)
  for (const path of [
    '.env',
    'private/invite.txt',
    'assets/unlisted.js',
    'assets/app-1.js.map',
    'assets%2f..%2f.env',
    'wechat-qr',
    'scripts/share-server.mjs',
  ])
    assert.equal((await get(path, { headers })).status, 404)
  const restarted = await start()
  assert.equal((await restarted.get('session', { headers })).status, 401)
  advance(7 * 86400)
  assert.equal((await get('session', { headers })).status, 401)
  assert.equal((await get('assets/app-1.js', { headers })).status, 401)
})

test('连续错六次会限速，客户端传来的地址不能绕过限速，到期自动恢复', async (t) => {
  const { start, advance } = await sandbox(t)
  const { post } = await start()
  for (let i = 0; i < 6; i++) {
    const rejected = await post(i === 0 ? null : 'not-valid', { 'X-Forwarded-For': '192.0.2.' + i })
    assert.equal(rejected.status, 401)
    assert(!rejected.headers.has('set-cookie'))
  }
  const throttle = await post()
  assert.equal(throttle.status, 429)
  assert.equal(throttle.headers.get('retry-after'), '60')
  advance(59)
  assert.equal((await post()).status, 429)
  advance(1)
  assert.equal((await post()).status, 204)
})

test('自动生成的码只写入私有目录，重新启动仍可用，环境变量不会覆盖它', async (t) => {
  const { start, stateDir } = await sandbox(t)
  const one = await start({ PLAY_CODE: undefined })
  const authFile = join(stateDir, 'invite.txt')
  const persisted = (await readFile(authFile, 'utf8')).trim()
  assert(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(persisted))
  if (process.platform !== 'win32') assert.equal((await stat(authFile)).mode & 0o077, 0)
  assert(!(await (await one.get('')).text()).includes(persisted))
  assert(one.invitation === one.url + '#invite=' + persisted)
  assert(one.message.includes('被关注回复文案'))
  assert(one.message.includes('关键词「海河」自动回复文案') && one.message.includes(one.invitation))
  assert.doesNotMatch(one.message, /以后发送/)
  const override = await start()
  assert.equal((await override.post(persisted)).status, 401)
  const next = await start({ PLAY_CODE: undefined })
  assert.equal((await next.post(persisted)).status, 204)
})

test('HTTPS 入口启用 Secure，可选公众号名转义、二维码只提供本地图片', async (t) => {
  const { root, start } = await sandbox(t)
  const origin = 'https://island.example'
  const image = join(root, 'sample.png')
  await writeFile(image, 'not image')
  await assert.rejects(start({ WECHAT_QR: image }), /PNG/)
  await assert.rejects(start({ WECHAT_QR: 'secrets.txt' }), /PNG/)
  await assert.rejects(start({ PLAY_CODE: '' }), /PLAY_CODE/)
  await assert.rejects(start({ PUBLIC_URL: origin + '/other' }), /PUBLIC_URL/)
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQMAAAAl21bKAAAAA1BMVEUAAACnej3aAAAACklEQVQI12NgAAAAAgAB4iG8MwAAAABJRU5ErkJggg==',
    'base64',
  )
  await writeFile(image, png)
  const { post, get, invitation } = await start({ PUBLIC_URL: origin, WECHAT_NAME: '<测试号>"&', WECHAT_QR: image })
  assert(invitation.startsWith(origin + '/#invite='))
  const entry = await (await get('')).text()
  assert.match(entry, /<summary>微信公众号 · &lt;测试号&gt;&quot;&amp;<\/summary>/)
  assert.match(entry, /长按图片识别/)
  assert.doesNotMatch(entry, /发送|从公众号获取邀请|CozeAI/)
  assert(!entry.includes(image))
  const qr = await get('wechat-qr')
  assert.equal(qr.headers.get('content-type'), 'image/png')
  assert.deepEqual(Buffer.from(await qr.arrayBuffer()), png)
  const reply = await post(example, { Origin: origin })
  assert.equal(reply.status, 204)
  assert.match(reply.headers.get('set-cookie')!, /^__Host-.*; Secure$/)
  const headers = { cookie: reply.headers.get('set-cookie')!.split(';')[0] }
  const game = await (await get('', { headers })).text()
  assert.match(game, /<meta name="haihe-wechat" content="&lt;测试号&gt;&quot;&amp;" data-qr="1">/)

  const onlyQR = await start({ WECHAT_QR: image, WECHAT_KEYWORD: '   ' })
  const html = await (await onlyQR.get('')).text()
  assert.match(html, /<summary>微信公众号<\/summary>/)
  assert.match(html, /src="\/wechat-qr"/)
  assert.doesNotMatch(html, /发送|搜索公众号/)
})

test('只配置公众号名时可搜索，明确设置关键词后才提示获取邀请', async (t) => {
  const { start } = await sandbox(t)
  const account = { WECHAT_NAME: '测试名称' }
  const basic = await start(account)
  const page = await (await basic.get('')).text()
  assert.match(page, /搜索公众号「测试名称」/)
  assert.doesNotMatch(page, /发送|\/wechat-qr|长按图片识别/)
  const unnamed = await start({ WECHAT_KEYWORD: '没有账号' })
  assert.doesNotMatch(await (await unnamed.get('')).text(), /<details>|没有账号/)

  const keyword = '试试"<>&'
  const configured = await start({ ...account, WECHAT_KEYWORD: '  ' + keyword + '  ' })
  const entry = await (await configured.get('')).text()
  assert.match(entry, /发送「<b>试试&quot;&lt;&gt;&amp;<\/b>」/)
  assert.doesNotMatch(entry, /试试"<>&|\/wechat-qr/)
  assert(configured.message.includes('以后发送「' + keyword + '」'))
  assert(configured.message.includes('关键词「' + keyword + '」自动回复文案'))
  const cookie = (await configured.post()).headers.get('set-cookie')!.split(';')[0]
  const game = await (await configured.get('', { headers: { cookie } })).text()
  assert.match(game, /content="测试名称" data-qr="0" data-keyword="试试&quot;&lt;&gt;&amp;"/)
})
