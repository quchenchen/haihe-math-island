// Public resources only. The code and all details of the build stay on the server.
export const escapeHTML = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

export function landing(name, qr, keyword = '') {
  const account = escapeHTML(name)
  const invite =
    name || qr
      ? `
    <details><summary>微信公众号${name ? ' · ' + account : ''}</summary>
      ${name ? '<p>在微信里搜索公众号「' + account + '」。</p>' : ''}
      ${qr ? '<img class="qr" src="/wechat-qr" alt="' + account + ' 公众号二维码"><small>在微信里长按图片识别，或用另一台设备的微信扫一扫。</small>' : ''}
      ${keyword ? '<p>在公众号对话框中发送「<b>' + escapeHTML(keyword) + '</b>」，查看邀请链接或邀请码。</p>' : ''}
    </details>`
      : ''
  return `<!doctype html>
<html lang="zh-CN"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#99e0fa">
  <title>海河数学奇幻岛 · 家长入口</title>
  <link rel="icon" type="image/svg+xml" href="/gull.svg">
  <script src="/invite.js"></script>
  <style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;position:relative;
    padding:32px 16px max(38px,env(safe-area-inset-bottom));font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;
    color:#16445b;background:linear-gradient(#8ed8ff 0%,#cff3fa 52%,#ffefca 73%,#6dd7dd 73% 76%,#53cbd7 76%,#199fb9 100%)}
  .view{position:absolute;inset:0;pointer-events:none;overflow:hidden}
  .view svg{display:block;position:absolute;width:max(100%,980px);height:auto;bottom:27%;left:50%;transform:translateX(-50%)}
  .view:after{content:"";position:absolute;inset:73% 0 0;opacity:.58;
    background:radial-gradient(ellipse 35px 2px at 26px 12px,#e5ffff 97%,transparent) 0 0/167px 55px,
    radial-gradient(ellipse 17px 2px at 105px 40px,#dcffff 95%,transparent) 0 0/137px 72px}
  main{width:min(100%,425px);z-index:1;text-align:center}
  .brand{display:flex;align-items:center;justify-content:center;font-size:clamp(22px,6.7vw,30px);line-height:1.12;gap:8px;
    letter-spacing:.03em;font-weight:900;text-shadow:0 2px 0 #fff;white-space:nowrap;margin:0 0 27px}
  .brand em{color:#007981;font-style:normal}
  .brand img{width:1.4em;filter:drop-shadow(0 2px 0 #fff)}
  .ticket{background:#fffef8;border:3px solid white;border-radius:27px;
    box-shadow:0 7px 0 #5da8b6,0 14px 32px #1b70942e;position:relative}
  .intro{border-radius:24px 24px 0 0;text-align:left;position:relative;padding:25px 20px 21px 27px;
    background:linear-gradient(118deg,#e7faf7,#f5fffa);border-bottom:2px dashed #afd0ce}
  .intro img{width:105px;position:absolute;right:22px;bottom:10px;transform:rotate(5deg);filter:drop-shadow(0 5px 0 #a9d9d04d)}
  .badge{display:inline-flex;align-items:center;gap:5px;color:#047578;background:#d1f3ed;
    font-size:13px;font-weight:800;line-height:1.15;padding:6px 11px;border-radius:14px}
  .badge:before{content:"";display:inline-block;width:7px;height:7px;background:#06a18e;border-radius:50%}
  h1{font-size:clamp(21px,5.2vw,26px);font-weight:850;letter-spacing:.03em;margin:9px 0 0}
  form{padding:23px 26px 19px;text-align:left}
  label{display:block;font-size:15px;font-weight:750;margin-bottom:8px}
  input,button{font:inherit;width:100%;height:54px;border-radius:15px}
  input{border:2px solid #a4d4d7;padding:0 14px;background:#f3fbfc;box-shadow:inset 0 2px 0 #dbf0f5;color:#123c53;
    font-size:17px;font-weight:650;letter-spacing:.035em;text-transform:uppercase}
  input::placeholder{font-size:16px;letter-spacing:0;color:#597982;font-weight:500}
  button{cursor:pointer;display:flex;justify-content:center;gap:12px;align-items:center;background:#ffd05d;
    border:2px solid #e8a52e;box-shadow:0 4px 0 #c87c27;font-size:19px;font-weight:850;color:#573718}
  button:active{transform:translateY(2px);box-shadow:0 2px 0 #c87c27}
  button:disabled{cursor:wait;background:#ffe298}
  button svg{width:24px;stroke:currentColor;stroke-width:2.6;fill:none;stroke-linecap:round;stroke-linejoin:round}
  #status{font-size:14px;line-height:1.4;min-height:21px;color:#396472;margin:7px 0 14px}
  #status[data-state=error],noscript{color:#af3413}
  .hint{margin:18px 0 0;text-align:center;font-size:14px;color:#406171;line-height:1.65}
  details{margin:0 24px 15px;border-top:1px solid #d3e9e7;padding:12px 0 0;overflow-wrap:anywhere}
  summary{color:#076970;cursor:pointer;list-style:none;font-weight:750;min-height:34px;line-height:34px}
  summary::-webkit-details-marker{display:none}
  summary:after{content:"";display:inline-block;width:7px;height:7px;border-right:2px solid;border-bottom:2px solid;margin:0 0 4px 10px;transform:rotate(45deg)}
  details[open] summary:after{transform:rotate(225deg);margin-bottom:0}
  details p{font-size:15px;line-height:1.6;margin:8px 0}
  details b{color:#00645d}
  .qr{display:block;width:min(240px,100%);height:auto;margin:10px auto;background:white;border-radius:8px;-webkit-touch-callout:default}
  small{display:block;color:#4b6e7a;line-height:1.6}
  footer{margin:25px auto 0;color:#114457;font-size:13px;font-weight:650;background:#edfeffe0;border-radius:16px;
    display:inline-block;padding:7px 15px;line-height:1.5}
  :focus-visible{outline:3px solid #0d7793;outline-offset:3px}
  @media(max-width:365px){
    .intro{padding:21px 15px}.intro img{width:80px;right:12px}form{padding:20px 16px 15px}
    .brand{margin-bottom:18px;font-size:21px}.hint{font-size:13px}.view svg{width:800px}
  }
  @media(max-height:580px){body{padding-top:18px}.brand{margin-bottom:12px}.intro{padding-block:17px}.intro img{width:88px}}
  </style>
</head><body>
 <div class="view" aria-hidden="true">
  <svg viewBox="0 0 1280 550" xmlns="http://www.w3.org/2000/svg">
    <g fill="#ffffff" opacity=".75"><path d="M34 190a27 27 0 0 1 32-23 37 37 0 0 1 72-4 33 33 0 0 1 45 27z"/>
    <path d="M989 235a30 30 0 0 1 37-22 41 41 0 0 1 79-6 27 27 0 0 1 38 28z"/><rect x="824" y="116" width="112" height="12" rx="6"/></g>
    <circle cx="956" cy="365" r="53" fill="#fff5b1"/>
    <g fill="none" stroke="#468da6" stroke-width="4" stroke-linecap="round"><path d="M259 210q12-3 19 7 6-12 19-11M293 185q9-2 13 5 5-8 13-7M982 156q10-3 18 6 8-13 17-10"/></g>
    <path fill="#aad2d1" d="M0 490h22v-70h41v33h35v-54h28v-41h13v35h25v55h38v20h75v-36h44v-50h83v47h490v-21h80v51h42v-48h40v-49h12v-60h6v60h21v70h58v-16h37v-27h62v60h28v101H0z"/>
    <path fill="#64b0b8" d="M0 520h60v-45h30v20h61v-28h55v15h105v-28h33v-15h45v41h499v-18h47v43h77v-39h94v-14h63v19h63v-33h48v112H0z"/>
    <g stroke="#498fa9" fill="none"><path d="m172 544 54-136 54 136" stroke-width="10"/>
    <circle cx="226" cy="408" r="110" stroke-width="7"/>
    <path d="M226 298v220m-110-110h220m-187-77 154 154m0-154L149 485m35-179 84 204m60-144-204 84m0-84 204 84m-144 60 84-204" stroke-width="3"/>
    <circle cx="226" cy="408" r="12" fill="#ffe988" stroke-width="6"/></g>
    <g fill="#fc8b59" stroke-width="3" stroke="#498fa9"><rect x="216" y="287" width="20" height="20" rx="5"/><rect x="106" y="398" width="20" height="20" rx="5"/><rect x="326" y="398" width="20" height="20" rx="5"/><rect x="138" y="321" width="20" height="20" rx="5"/><rect x="294" y="321" width="20" height="20" rx="5"/></g>
    <path d="M836 527Q1046 339 1257 527M952 451v78m45-90v90m50-99v99m50-89v89m44-78v78" fill="none" stroke="#458ca9" stroke-width="9"/>
    <path d="M0 531h1280v19H0z" fill="#308aa8"/><path d="M0 530h1280" stroke="#fffeea" stroke-width="7"/>
  </svg>
 </div>
 <main>
  <div class="brand"><img src="/helm.svg" alt=""><span>海河<em>数学</em>奇幻岛</span></div>
  <section class="ticket">
   <div class="intro"><div class="badge">家长入口</div><h1>小船等你登岛</h1><img src="/gull.svg" alt="海鸥船长"></div>
   <form id="entry" autocomplete="off" method="post" action="/invite">
    <label for="pass">邀请码</label>
    <input id="pass" type="text" placeholder="输入收到的邀请码" maxlength="64" autocapitalize="characters" spellcheck="false" autocorrect="off" aria-describedby="status" required>
    <p id="status" role="status" aria-live="polite">字母不分大小写</p>
    <button type="submit"><span>进入小岛</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button>
    <p class="hint">朋友可以直接把邀请链接或邀请码发给你。<br>无需关注公众号，也可以受邀游玩。</p>
    <noscript>请在浏览器中启用 JavaScript 后再使用邀请。</noscript>
   </form>
   ${invite}
  </section>
  <footer>无需注册 · 游戏进度保存在当前浏览器</footer>
 </main>
</body></html>`
}

// Run before the document loads, including when an existing session opens an invite again.
export const entryJS = `
(() => {
  function takeInvite() {
    const fragment = new URLSearchParams(location.hash.slice(1))
    if (!fragment.has('invite')) return ''
    history.replaceState(null, '', location.pathname + location.search)
    return fragment.get('invite') || ''
  }
  let invitation = takeInvite()
  let use = () => {}
  addEventListener('hashchange', () => { const value = takeInvite(); if (value) use(value) })
  addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('entry')
    if (!form) { invitation = ''; return }
    const input = document.getElementById('pass')
    const status = document.getElementById('status')
    const button = form.querySelector('button')
    function message(text, error) {
      status.textContent = text
      status.dataset.state = error ? 'error' : 'info'
    }
    use = async (code) => {
      if (button.disabled) return
      if (!code.trim()) { message('请先输入邀请码。', true); input.focus(); return }
      button.disabled = true
      input.readOnly = true
      message('正在核对邀请…')
      try {
        const reply = await fetch('/invite', {
          method:'POST', credentials:'same-origin', cache:'no-store',
          headers:{'Content-Type':'application/json'}, body: JSON.stringify({code})
        })
        if (reply.status === 429) {
          message('试得有点多，请过 ' + (reply.headers.get('retry-after') || 60) + ' 秒再试。', true)
        } else if (reply.status === 204) {
          input.value = ''
          const check = await fetch('/session', { method:'HEAD', credentials:'same-origin',cache:'no-store' })
          if (check.status !== 204) {
            message('请允许这个网站使用 Cookie，或换个浏览器重开邀请。', true)
          } else {
            message('验证成功，正在登岛…')
            location.replace('/')
            return
          }
        } else if (reply.status === 401 || reply.status === 400 || reply.status === 413) {
          message('邀请码没有对上，请核对字母、数字和连接号。', true)
        } else {
          message('暂时无法验证，请从原邀请链接重新打开。', true)
        }
      } catch {
        message('没连上小岛，请检查网络后再试。',true)
      }
      input.readOnly = false
      button.disabled = false
    }
    form.addEventListener('submit', (e) => {e.preventDefault();use(input.value)})
    if (invitation) { use(invitation); invitation = '' }
  })
})()
`
