import { startAdventure } from './adventure'
import './style.css'
import { playtimePanel, timeEntry } from './playtime-panel'
import cozeQR from '../docs/images/cozeai-wechat.png?inline'
import { charts, activities } from './methods/catalog'
import { ferryMethods } from './methods/island'
import { dismissMethod, showMethod, reflect, methodButton, methodOpen } from './methods/panel'
import { destination, orders, schedules, explain } from './dispatch'
import {
  createElement,
  type IconNode,
  Volume2,
  VolumeX,
  Ship,
  Anchor,
  House,
  BookOpen,
  Map,
  ChevronRight,
  ArrowRight,
  ChevronLeft,
  Settings,
  Lightbulb,
  UsersRound,
  Minus,
  Plus,
  Undo2,
  X,
  RotateCw,
  Pickaxe,
  LockKeyhole,
  TimerReset,
  Download,
  Upload,
  BadgeCheck,
  Sparkles,
  LifeBuoy,
} from 'lucide'
import { change, hint, inspect, TRIPS, type Triple } from './game'
import { load, save, parseSave, key } from './save'
import { names, paints, launch, sync, hit, isFlat, type View } from './world'
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const top = $('#top'),
  hud = $('#hud'),
  pins = $('#pins'),
  tips = $('#tips'),
  popup = $<HTMLDialogElement>('#popup')
const icon = (i: IconNode, s = 24) =>
  createElement(i, { width: s, height: s, 'stroke-width': 2.55, 'aria-hidden': 'true' }).outerHTML
const btn = (action: string, ico: IconNode, label: string, cl = 'round', text = '', size = 23) =>
  `<button class="${cl}" data-act="${action}" title="${label}" aria-label="${label}">${icon(ico, size)}${text}</button>`
let data = load()
let adventure: ReturnType<typeof startAdventure> | undefined
let boatReady = false
const stations = ['直沽', '棉三', '金茂']
let building = false,
  sailing = false,
  rotation = 0,
  cursor = -1,
  material = 0
let timer = 0,
  hintStep = 0,
  wrong = 0,
  prevWrong = '',
  boardUndo: Triple[] = []
let blockUndo: { i: number; blocks: number[] }[] = []
const trip = () => TRIPS[data.current]
const plan = () => data.plans[data.current]
const status = () => inspect(trip(), plan())
const view = (): View => ({
  remaining: status().remaining,
  count: trip().seats - status().free,
  dock: data.selected,
  building,
  blocks: data.blocks,
  cursor,
  rotation,
  sailing,
})
let audio: AudioContext | undefined
function note(key = 640, length = 0.14, delay = 0) {
  if (!data.sound || !window.AudioContext || playtime.dialog.open) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const oscillator = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(key, t)
    gain.gain.setValueAtTime(0.002, t)
    gain.gain.exponentialRampToValueAtTime(0.115, t + 0.013)
    gain.gain.exponentialRampToValueAtTime(0.0002, t + length)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(t)
    oscillator.stop(t + length + 0.05)
  } catch {
    /* The rest of the game works when audio is blocked. */
  }
}
function ring() {
  note(784, 0.4)
  note(1046, 0.45, 0.1)
}
function store() {
  const ok = save(data)
  document.body.classList.toggle('nosave', !ok)
  $('#storage').hidden = ok
}
function quiet() {
  clearTimeout(timer)
  tips.classList.remove('on')
  tips.innerHTML = ''
}
function tell(text: string, wait = 3900, more = false) {
  quiet()
  tips.innerHTML = `<img src="./gull.svg" alt=""> <span>${text}</span>${more ? btn('hint', Lightbulb, '再提示一步', 'small', '再提示', 17) : ''}`
  tips.classList.add('on')
  timer = window.setTimeout(quiet, wait)
}
function modal(title: string, body: string, type = '') {
  quiet()
  popup.className = type
  popup.innerHTML = `<div class="sheet"><div class="sheetTitle"><h2>${title}</h2>${btn('close', X, '关闭', 'close', '', 22)}</div>${body}</div>`
  // A ferry can arrive during a break. Don't put its reward over the time lock.
  if (!popup.open && playtime.dialog.open) {
    playtime.dialog.addEventListener('close', () => popup.showModal(), { once: true })
  } else if (!popup.open) popup.showModal()
}
popup.addEventListener('click', (ev) => {
  if (ev.target === popup) popup.close()
})
popup.addEventListener('close', () => {
  if (autoNext) {
    autoNext = false
    next()
  }
})
function buildUI() {
  const label = [0, 1, 2]
    .map(
      (i) =>
        `<button class="pin" data-dock="${i}"><span class="pinName">${icon(Anchor, 19)}${stations[i]}</span><span class="people">${icon(UsersRound, 18)}<b></b></span></button>`,
    )
    .join('')
  pins.innerHTML = `<svg class="routes" aria-hidden="true"></svg>
  <span id="wake"><i></i><i></i><i></i></span>${label}
  <span class="birds" aria-hidden="true"><b></b><b></b><b></b></span>`
  top.innerHTML = `${btn('island', ChevronLeft, '回到小岛', 'round', '回到小岛', 20)}<nav>
    <button type="button" class="method-link ferry-method" data-act="ferryMethod" aria-haspopup="dialog">${icon(BookOpen, 19)}<span class="on-boat">解题思路</span><span class="on-land">建造思路</span></button>
    ${btn('log', Map, '航海日志', 'topbtn', '<span>航海日志</span>')}
    ${btn('build', House, '我的船屋', 'topbtn', '<span>我的船屋</span>')}
    ${btn('sound', data.sound ? Volume2 : VolumeX, '音效', 'topbtn')}
    ${btn('settings', Settings, '设置与帮助', 'topbtn')}</nav>
    <div id="storage" hidden>暂时无法存档，可在设置中备份</div>`
  hud.innerHTML = `<div id="panel">
    <div class="guide">
      <div class="captain"><span></span><img src="./gull.svg" alt="小海鸥"></div>
      <div class="mission"><div><span id="step"></span><b id="title"></b></div><p id="goal"></p></div>
    </div>
    <section class="controls">
      <div class="dockInfo">
        <div><b id="dockTitle"></b><span id="scale"></span></div>
        <div class="gauge"><div id="meter"></div><i></i><strong></strong></div>
      </div>
      <div class="stepper">${btn('minus', Minus, '让一名乘客下船', 'adjust', '', 26)}<div><b id="onboard"></b><small>已接</small></div>${btn('plus', Plus, '接一名乘客上船', 'adjust plus', '', 26)}</div>
    </section>
    <div class="voyage">
      ${btn('hint', Lightbulb, '提示', 'hint', '<small>提示</small>', 26)}
      <div class="split"></div>
      <div class="counter"><div>${icon(UsersRound, 21)}<b id="seated"></b><em>/</em><b id="capacity"></b></div><div id="slots"></div></div>
      <button data-act="go" class="primary go">${icon(Ship, 23)}出发</button>
    </div>
    <div id="floating">${btn('overview', ChevronLeft, '返回全景', 'round', '全景', 20)}${btn('undo', Undo2, '撤销上一步', 'round', '撤销', 19)}</div>
  </div>
  <div id="toolbox"></div>`
}
function render() {
  const current = trip(),
    { remaining, free } = status(),
    selected = data.selected
  document.body.classList.toggle('build', building)
  document.body.classList.toggle('dock', !building && selected >= 0)
  document.body.classList.toggle('sailing', sailing)
  if (building) renderTools()
  else {
    for (let i = 0; i < 3; i++) {
      const b = $<HTMLButtonElement>('[data-dock="' + i + '"]')
      b.classList.toggle('chosen', selected === i)
      b.classList.toggle('safe', false)
      b.setAttribute('aria-pressed', String(selected === i))
      b.setAttribute('aria-label', stations[i] + '码头，等候 ' + remaining[i] + ' 人')
      b.querySelector('b')!.textContent = String(remaining[i])
    }
    $('#title').textContent = current.title
    $('#step').textContent = '第 ' + (data.current + 1) + ' 趟'
    $('#goal').innerHTML = `点码头接满船，每站最多留 <b>${current.limit}</b> 人。`
    if (selected >= 0) {
      $('#onboard').textContent = String(plan()[selected])
      $('#dockTitle').innerHTML = stations[selected] + '还剩 <b>' + remaining[selected] + '</b> 人'
      $('#scale').textContent = '1 格 = ' + current.unit + ' 人'
      const pct = remaining[selected] * 5
      $('#meter').style.width = pct + '%'
      $('#meter').classList.toggle('over', false)
      $('.gauge').style.setProperty('--tick', current.unit * 5 + '%')
      $('.gauge').style.setProperty('--limit', current.limit * 5 + '%')
      $('.gauge strong').textContent = '最多 ' + current.limit + ' 人'
      $('.gauge').setAttribute('aria-label', '候船人数 ' + remaining[selected] + '，每格 ' + current.unit + ' 人')
      for (let action of ['plus', 'minus']) {
        const muted = action === 'minus' ? !plan()[selected] : !free || !remaining[selected]
        $('[data-act="' + action + '"]').classList.toggle('muted', muted)
      }
    }
    $('[data-act=undo]').toggleAttribute('disabled', !boardUndo.length)
    $('#seated').textContent = String(current.seats - free)
    $('#capacity').textContent = String(current.seats)
    $('#slots').innerHTML = Array.from(
      { length: current.seats },
      (_, i) => '<i class="' + (i < current.seats - free ? 'filled' : '') + '"></i>',
    ).join('')
    $('.go').classList.toggle('ready', free === 0)
  }
  const sound = $('[data-act=sound]')
  sound.innerHTML = icon(data.sound ? Volume2 : VolumeX, 23)
  sound.setAttribute('aria-label', data.sound ? '关闭音效' : '开启音效')
  sound.title = data.sound ? '关闭音效' : '开启音效'
  const ferryLink = $('[data-act=ferryMethod]')
  ferryLink.title = building ? '建造思路' : '解题思路'
  ferryLink.setAttribute('aria-label', ferryLink.title)
  const build = $('[data-act=build]')
  build.innerHTML = building ? icon(Ship, 23) + '<span>回码头</span>' : icon(House, 23) + '<span>我的船屋</span>'
  build.title = building ? '回码头' : '我的船屋'
  build.setAttribute('aria-label', build.title)
  if (boatReady) sync(view())
}
function choose(i: number) {
  if (i === data.selected) {
    tell('点加号让人上船，点减号送人回岸。')
    return
  }
  quiet()
  data.selected = i
  note(490 + i * 78)
  render()
  store()
}
function adjust(delta: number) {
  const i = data.selected
  if (i < 0) return
  const updated = change(trip(), plan(), i, delta)
  if (updated === plan()) {
    if (delta === -1) tell('还没有从' + stations[i] + '接人。换个码头试试！')
    else if (!status().free) tell(status().solved ? '坐满啦，点「出发」！' : '船坐满了，可以先让几个人回岸。')
    else tell('本站已经没有人在等船啦。')
    return
  }
  quiet()
  boardUndo.push(plan())
  data.plans[data.current] = updated
  if (boardUndo.length > 80) boardUndo.shift()
  const { free } = status()
  note((delta > 0 ? 460 : 340) + (trip().seats - free) * 24, 0.14)
  render()
  store()
  if (free === 0) {
    ring()
    tell('已坐满。看看各站还剩几人，再点「出发」。', 2700)
  }
}
function showHint() {
  if (status().solved) {
    tell('人都接好啦，点「出发」！')
    return
  }
  hintStep = Math.min(3, hintStep + 1)
  data.helped[data.current] = true
  store()
  tell(hint(trip(), plan(), hintStep), 7800, hintStep < 3 && !status().solved)
  note(698)
}
let autoNext = false
let lastSailing = ''
function voyageMethod(after = false) {
  if (building) {
    showMethod(activities[3].card, activities[3].label, { activity: true })
    return
  }
  const id = data.current
  showMethod(ferryMethods[id], trip().title, {
    onReveal:
      !after && !data.helped[id] && !status().solved
        ? () => {
            data.helped[id] = true
            store()
          }
        : undefined,
    summary: after ? lastSailing : undefined,
    returnLabel: after ? '返回通航页' : '回去接人',
  })
}
function depart() {
  if (!status().solved) {
    note(300, 0.25)
    const v = plan().join(',')
    const revised = v !== prevWrong
    if (revised) {
      prevWrong = v
      wrong++
    }
    if (wrong >= 2) {
      if (!revised) {
        tell(hint(trip(), plan(), hintStep), 7800, hintStep < 3)
        return
      }
      hintStep = Math.max(1, hintStep)
      showHint()
      return
    }
    const { free, excess } = status()
    if (free > 0)
      tell(
        excess.reduce((a, b) => a + b, 0) > free
          ? hint(trip(), plan(), 1)
          : '还有 ' + free + ' 个空位。坐满船，每站最多留 ' + trip().limit + ' 人。',
        4500,
        true,
      )
    else
      tell(
        stations[excess.indexOf(Math.max(...excess))] + '还多了 ' + Math.max(...excess) + ' 人。能腾几个座位吗？',
        4800,
        true,
      )
    return
  }
  quiet()
  sailing = true
  const id = data.current,
    first = !data.completed[id]
  data.completed[id] = true
  if (!data.helped[id]) data.independent[id] = true
  const text = plan()
    .map((n, i) => stations[i] + '接 ' + n + ' 人')
    .join('，')
  lastSailing =
    text +
    '。各站剩下 ' +
    status().remaining.join('、') +
    ' 人，都不超过 ' +
    trip().limit +
    ' 人。共接 ' +
    plan().join(' + ') +
    ' = ' +
    trip().seats +
    ' 人。'
  render()
  // Retire only a trip which has actually sailed. A full boat may still be waiting at a dock.
  data.plans[id] = [0, 0, 0]
  data.helped[id] = false
  data.selected = -1
  store()
  note(370, 0.38)
  note(494, 0.5, 0.27)
  setTimeout(() => {
    sailing = false
    const all = data.completed.every(Boolean)
    const more = all ? '再玩一趟' : '下一趟'
    const reward = (first ? '得到新建材' : '已收集') + ' · ' + names[4 + id]
    autoNext = true
    modal(
      '顺利通航！',
      `
      <div class="victory"><span class="prize" style="--paint:${paints[4 + id]}">${icon(Sparkles, 34)}</span>
      <h3>${reward}</h3><p>${text}。船上刚好 ${trip().seats} 人，每站都没超过 ${trip().limit} 人。</p>
      <p class="sub">${all ? '六趟都完成了！第 2、5、6 趟还有别的接法哦。' : '新建材可以放在自己的船屋里。'}</p></div>
      ${reflect(ferryMethods[id], 'voyageReview', 'data-act')}
      <div class="row">${btn('rewardBuild', House, '去建造', 'secondary', '去建造', 21)}
      <button class="primary" data-act="next">${more}${icon(ArrowRight, 22)}</button></div><button class="bonusLink" data-act="dispatch">${icon(Ship, 19)} 看客流图，派一艘加班船 ${icon(ChevronRight, 17)}</button>`,
      'success',
    )
    ;[523, 659, 784, 1047].forEach((n, i) => note(n, 0.38, i * 0.115))
  }, 1050)
}
function resetHelp() {
  hintStep = wrong = 0
  prevWrong = ''
  boardUndo = []
}
function route(i: number, reset = false) {
  building = false
  resetHelp()
  data.current = i
  if (reset) {
    data.plans[i] = [0, 0, 0]
    data.helped[i] = false
  }
  data.selected = -1
  quiet()
  render()
  store()
}
function next() {
  let n = (data.current + 1) % TRIPS.length
  for (let k = 0; k < TRIPS.length; k++) {
    const i = (n + k) % TRIPS.length
    if (!data.completed[i]) {
      n = i
      break
    }
  }
  route(n)
}

let dispatchId = 0
let chartShown = 0
let chartSummary = ''
let sent = false
function dispatch() {
  sent = false
  chartShown = dispatchId
  chartSummary = ''
  const q = schedules[chartShown]
  const ticks = Array.from({ length: 20 / q.unit + 1 }, (_, i) => i * q.unit)
  const yTicks = ticks.map((n) => `<div style="bottom:${n * 5}%"><span>${n}</span></div>`).join('')
  const groups = stations
    .map(
      (name, i) => `<div class="pair">
    <i class="am" style="height:${q.morning[i] * 5}%"></i><i class="pm" style="height:${q.afternoon[i] * 5}%"></i>
    <span>${name}</span></div>`,
    )
    .join('')
  const choices = stations
    .map((name, i) => `<button class="secondary" data-send="${i}">${icon(Ship, 18)}${name}</button>`)
    .join('')
  modal(
    '派出加班船',
    `
    <div class="dispatch-context"><p class="order">${orders[q.kind]}</p>${methodButton('chartMethod', '解题思路', 'data-act')}</div>
    <div class="bar-chart">
      <div class="key"><span>每格 ${q.unit} 人</span><b><i class="am"></i>上午</b><b><i class="pm"></i>下午</b></div>
      <div class="plot" role="img" aria-label="${stations.map((n, i) => n + '上午' + q.morning[i] + '人，下午' + q.afternoon[i] + '人').join('。')}">
        ${yTicks}${groups}
      </div>
    </div>
    <p class="dispatch-feedback" role="status">选一个码头，让加班船开过去。</p>
    <div class="dispatch-review"></div><div class="choices">${choices}</div>`,
    'bonus',
  )
}
function sendShip(i: number) {
  const q = schedules[dispatchId]
  const arrived = destination(q) === i
  if (sent) return
  const result = stations[i] + '上午 ' + q.morning[i] + ' 人，下午 ' + q.afternoon[i] + ' 人，' + explain(q, i) + '。'
  if (!arrived) {
    note(350, 0.22)
    $('.dispatch-feedback').textContent =
      q.kind === 'afternoon'
        ? stations[i] + '下午有 ' + q.afternoon[i] + ' 人。再看看别站的橙色柱子。'
        : result + '再比比别的码头！'
    return
  }
  sent = true
  ring()
  $('.pair:nth-last-child(' + (3 - i) + ')').classList.add('destination')
  $('.dispatch-feedback').textContent =
    '船到' + stations[i] + '啦！' + (q.kind === 'afternoon' ? '这里下午有 ' + q.afternoon[i] + ' 人，最多。' : result)
  $('.choices').innerHTML =
    '<button class="secondary" data-act="close">回到海河</button><button class="primary" data-act="another">再派一艘</button>'
  const conclusion = stations.map((station, j) => station + explain(q, j)).join('，') + '。'
  chartSummary =
    stations
      .map((station, j) => {
        const am = q.morning[j],
          pm = q.afternoon[j]
        if (q.kind === 'afternoon')
          return station + '下午 ' + pm / q.unit + ' 格，' + pm / q.unit + ' × ' + q.unit + ' = ' + pm + ' 人。'
        if (q.kind === 'sum') return station + '合计 ' + am + ' + ' + pm + ' = ' + (am + pm) + ' 人。'
        if (am > pm) return station + '减少 ' + am + ' − ' + pm + ' = ' + (am - pm) + ' 人。'
        return station + '增加 ' + pm + ' − ' + am + ' = ' + (pm - am) + ' 人。'
      })
      .join('\n') +
    '\n' +
    stations[i] +
    '最需要这趟加班船。'
  $('.dispatch-review').innerHTML =
    '<p>' + conclusion + '</p>' + reflect(charts[chartShown], 'chartMethod', 'data-act')
  dispatchId = (dispatchId + 1) % schedules.length
}

function log() {
  modal(
    '航海日志',
    `
    <p class="sub">已通航 ${data.completed.filter(Boolean).length} / 6 趟 · 选一趟随时出发</p>
    <div class="journeys">${TRIPS.map(
      (t, i) => `<button class="journey ${i === data.current ? 'here' : ''}" data-trip="${i}">
      <span>${data.completed[i] ? icon(BadgeCheck, 22) : '0' + (i + 1)}</span>
      <div><b>${t.title}</b><small>${t.seats} 座 · 每站最多留 ${t.limit} 人</small></div>
      <em>${data.independent[i] ? '独立通航' : data.completed[i] ? '已通航' : i === data.current ? '本趟' : '出发'}</em>${icon(ChevronRight, 18)}</button>`,
    ).join('')}
    </div>
    <button class="bonusLink" data-act="dispatch">${icon(Ship, 19)} 看客流图，派一艘加班船 ${icon(ChevronRight, 17)}</button>
    <p class="fine">用提示也可以拿到建材。下次自己试试不同的接法吧！</p>`,
  )
}
// The household and offline builds share one local image. Even an empty
// share-service configuration overrides it so other hosts can opt out.
function parentChannel() {
  const info = document.querySelector<HTMLMetaElement>('meta[name="haihe-wechat"]')
  const account = info ? info.content : 'CozeAI'
  const image = info ? (info.dataset.qr === '1' ? '/wechat-qr' : '') : cozeQR
  if (!account && !image) return
  const keyword = info?.dataset.keyword
  const details = document.createElement('details')
  details.className = 'family-account'
  const summary = document.createElement('summary')
  summary.textContent = '给家长 · ' + (account ? account + ' 公众号' : '微信公众号')
  const description = document.createElement('p')
  const search = account ? '在微信里搜索公众号「' + account + '」。' : ''
  description.textContent =
    search + (keyword ? '在公众号对话框发送「' + keyword + '」可获取邀请。' : '是否关注由家长决定，不影响游玩。')
  details.append(summary, description)
  if (image) {
    const img = document.createElement('img')
    img.alt = (account ? account + ' ' : '') + '微信公众号二维码'
    img.src = image
    const tip = document.createElement('p')
    tip.className = 'scan-tip'
    tip.textContent = '用微信扫一扫，或截屏后从「扫一扫」的相册中识别。'
    details.append(img, tip)
    img.addEventListener('load', () => {
      if (details.open && details.isConnected) details.scrollIntoView({ block: 'nearest' })
    })
    img.addEventListener('error', () => {
      img.remove()
      tip.textContent = account ? '二维码暂时无法显示，请按上面的名称搜索。' : '二维码暂时无法显示，请稍后再试。'
    })
  }
  details.addEventListener('toggle', () => {
    if (details.open) details.scrollIntoView({ block: 'nearest' })
  })
  popup.querySelector('.settings')!.after(details)
}
function help() {
  const island = adventure?.live()
  modal(
    '设置与帮助',
    `${timeEntry}<div class="helpBox">
    ${island ? '<h3>怎样探索小岛？</h3><p>点站名接任务，或者点地图任选一站。左下的摇杆能走路，拖动场景可以转向。</p><p>收集木头、石料和星砂，打开背包合成装备。点手册查看掌握情况或重试。</p><p>点「建造」选整栋图纸，点「一键建造」。想逐层放积木，选「自由搭」。点已建楼房还能帮它备料挂灯。</p><p>点「今日闯关」飞往星邮群岛，靠近信箱或点「接题」。8 座岛一次全开，做完 31 关就能通关，选做题还能升级奖杯。打开左上角的邮路图可以换岛、看回信。独立完成两种变式可收集星羽，邀请伙伴同行。</p><p>点右上角「造城接单」看 34 项工程。每项首过和独立验收各增加一个建筑名额。提示和答错会留在复练清单。</p><h3>摆渡和船屋怎么玩？</h3>' : '<h3>小船怎么玩？</h3>'}
    <p>点岸上的码头或站名，按「＋」接一人，按「−」让人回到本站。点另一个码头就能换站。</p>
    <p>看候船牌，核对每站还剩多少人。每站都达标，还要坐满才能出发。</p>
    <p>想盖房子？点小屋，选建材，点一下格子预览，再点一下放好。可以随时撤销。</p></div>
    <div class="settings">
    ${island ? btn('showGuide', LifeBuoy, '岛上玩法', 'secondary', '岛上玩法', 19) : btn('restart', TimerReset, '重新开始这一趟', 'secondary', '重新开始这一趟', 19)}
    ${island ? btn('book', BookOpen, '冒险手册', 'secondary', '冒险手册', 19) : btn('book', BookOpen, '查看航海日志', 'secondary', '查看航海日志', 19)}
    ${btn('export', Download, '备份进度', 'secondary', '备份进度', 19)}
    ${btn('import', Upload, '恢复进度', 'secondary', '恢复进度', 19)}
    </div>
    <p class="fine">${(island ? adventure?.flat : isFlat()) ? '当前使用平面模式。' : '当前使用 3D 模式。'}进度存在本机浏览器中，清理数据或换设备前记得备份。</p>
    <input id="file" type="file" accept=".json,application/json" hidden>`,
  )
  playtime.updateEntry()
  parentChannel()
  $<HTMLInputElement>('#file').onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    let value = null
    try {
      value = file.size < 60000 ? parseSave(await file.text()) : null
    } catch {}
    if (!value) {
      modal('没能读到进度', '<p>请选择从海河数学奇幻岛导出的 JSON 备份。当前进度没有改变。</p>')
      return
    }
    const incoming = value
    modal(
      '恢复这份进度？',
      `<p>备份中完成了 ${value.completed.filter(Boolean).length} 趟。${value.adventure ? '另含 ' + value.adventure.marks.filter((m) => m.wins).length + ' 项已完成委托。' + (value.adventure.harbor ? '造城已交付 ' + value.adventure.harbor.log.count + ' 单，已建 ' + value.adventure.harbor.districts.length + ' 栋。' : '此备份没有造城记录。') + '将替换探索进度、背包、工地和摆渡存档。' : '这是旧版备份，只替换摆渡和船屋，保留小岛进度。'}</p>
    <div class="row"><button data-act="close" class="secondary">取消</button><button id="replace" class="primary">确认恢复</button></div>`,
    )
    $('#replace').onclick = () => {
      popup.close()
      if (!incoming.adventure && data.adventure) incoming.adventure = data.adventure
      data = incoming
      adventure?.refresh()
      building = false
      cursor = -1
      material = 0
      blockUndo = []
      resetHelp()
      render()
      store()
      tell('进度已恢复。')
    }
  }
}
function tools() {
  const palette = paints
    .map(
      (col, i) =>
        `<button class="block" title="${names[i]}" aria-label="${names[i]}" data-mat="${i}" style="--paint:${col}"><span></span></button>`,
    )
    .join('')
  $('#toolbox').innerHTML = `<div class="toolsRow"><b id="material"></b>
    ${btn('turn', RotateCw, '转动地块', 'tool', '转向', 19)}
    ${btn('dig', Pickaxe, '拆下方块', 'tool', '拆除', 19)}
    ${btn('revert', Undo2, '撤销搭建', 'tool', '撤销', 19)}
    ${btn('build', Ship, '回码头', 'tool blue', '回码头', 19)}</div>
    <div class="palette">${palette}</div>`
}
function renderTools() {
  $('#material').textContent = material === -1 ? '拆除' : names[material]
  $('.palette')
    .querySelectorAll<HTMLButtonElement>('button')
    .forEach((b, i) => {
      const locked = i > 3 && !data.completed[i - 4]
      b.classList.toggle('locked', locked)
      b.classList.toggle('active', i === material)
      b.setAttribute('aria-pressed', String(material === i))
      b.innerHTML = '<span></span>' + (locked ? icon(LockKeyhole, 16) : '')
    })
  $('[data-act=revert]').toggleAttribute('disabled', blockUndo.length === 0)
  $('[data-act=turn]').hidden = isFlat()
  $('[data-act=dig]').classList.toggle('active', material === -1)
}
function build() {
  quiet()
  building = !building
  cursor = -1
  render()
  note(588)
  if (building) tell('选好建材，点格子预览，再点一次放好。', 4000)
}
function setBlock(i: number) {
  if (i < 0) {
    cursor = -1
    render()
    return
  }
  if (cursor !== i) {
    quiet()
    cursor = i
    note(440)
    render()
    return
  }
  const blocks = data.blocks[i]
  if (material < 0 && !blocks.length) {
    tell('这里是草地，选一块建材吧！')
    return
  }
  if (material >= 0 && blocks.length >= 5) {
    tell('已经有 5 层啦！可以拆下顶上一块。')
    return
  }
  blockUndo.push({ i, blocks: [...blocks] })
  if (blockUndo.length > 128) blockUndo.shift()
  if (material === -1) blocks.pop()
  else blocks.push(material)
  cursor = -1
  note(material < 0 ? 310 : 612, 0.12)
  render()
  store()
}

function act(name: string) {
  switch (name) {
    case 'island':
      quiet()
      building = false
      render()
      adventure?.enter()
      return
    case 'overview':
      choose(-1)
      return
    case 'close':
      popup.close()
      return
    case 'sound':
      data.sound = !data.sound
      render()
      store()
      note()
      return
    case 'plus':
      adjust(1)
      return
    case 'minus':
      adjust(-1)
      return
    case 'ferryMethod':
      quiet()
      voyageMethod()
      return
    case 'voyageReview':
      voyageMethod(true)
      return
    case 'chartMethod':
      showMethod(charts[chartShown], '加班船 · 第 ' + (chartShown + 1) + ' 张图', {
        summary: chartSummary,
        returnLabel: '回到客流图',
      })
      return
    case 'hint':
      showHint()
      return
    case 'undo': {
      const prev = boardUndo.pop()
      if (prev) {
        data.plans[data.current] = prev
        quiet()
        render()
        store()
        note(392)
      }
      return
    }
    case 'go':
      depart()
      return
    case 'log':
    case 'book':
      if (adventure?.live()) {
        popup.close()
        document.querySelector<HTMLButtonElement>('[data-do=journal]')!.click()
        return
      }
      log()
      return
    case 'dispatch':
    case 'another':
      dispatch()
      return
    case 'showGuide':
      popup.close()
      document.querySelector<HTMLButtonElement>('[data-do=quest]')!.click()
      return
    case 'settings':
      help()
      return
    case 'playtime':
      playtime.manage()
      return
    case 'next':
      popup.close()
      return
    case 'rewardBuild':
      autoNext = false
      material = data.current + 4
      popup.close()
      next()
      build()
      return
    case 'build':
      build()
      return
    case 'turn':
      rotation = (rotation + 1) % 4
      cursor = -1
      render()
      note(551)
      return
    case 'dig':
      material = material === -1 ? 0 : -1
      cursor = -1
      render()
      tell(material < 0 ? '点同一格两次，拆掉最上面的一块。' : '选好白墙啦。')
      return
    case 'revert': {
      const prev = blockUndo.pop()
      if (prev) {
        data.blocks[prev.i] = prev.blocks
        cursor = -1
        render()
        store()
        note(343)
      }
      return
    }
    case 'restart':
      modal(
        '这趟重新来？',
        '<p>乘客会回到原来的码头，已获得的建材与船屋会保留。</p><div class="row"><button data-act="close" class="secondary">取消</button><button data-act="confirmReset" class="primary">重新开始</button></div>',
      )
      return
    case 'confirmReset':
      popup.close()
      route(data.current, true)
      return
    case 'export': {
      const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.download = '海河数学奇幻岛-进度.json'
      link.href = url
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 5000)
      return
    }
    case 'import':
      $('#file').click()
      return
  }
}

document.addEventListener('click', (e) => {
  if (sailing) return
  const el = e.target as HTMLElement,
    b = el.closest('button')
  if (b) {
    if (b.dataset.act) act(b.dataset.act)
    else if (b.dataset.send != null) sendShip(+b.dataset.send)
    else if (b.dataset.dock != null) choose(+b.dataset.dock)
    else if (b.dataset.trip != null) {
      const i = +b.dataset.trip
      popup.close()
      route(i)
      note(580)
    } else if (b.dataset.mat != null) {
      const i = +b.dataset.mat
      if (i > 3 && !data.completed[i - 4]) tell('完成第 ' + (i - 3) + ' 趟，收集「' + names[i] + '」。')
      else {
        material = i
        cursor = -1
        quiet()
        render()
        note(644)
      }
    }
  } else if (!popup.open && el.id === 'world') {
    const i = hit(e.clientX, e.clientY)
    if (building) setBlock(i)
    else if (i >= 0) choose(i)
    else if (data.selected >= 0) choose(-1)
    else tell('点一下码头的名字，小船就会开过去。')
  }
})
window.addEventListener('keydown', (ev) => {
  if (playtime.dialog.open || methodOpen() || popup.open || sailing || adventure?.live()) return
  if (ev.key === 'Escape') {
    if (building) build()
    else if (data.selected >= 0) choose(-1)
  }
  if (building) return
  if (['1', '2', '3'].includes(ev.key)) choose(+ev.key - 1)
  if (ev.key === '+' || ev.key === '=') adjust(1)
  if (ev.key === '-') adjust(-1)
})

window.addEventListener('storage', (ev) => {
  if (ev.key !== key || !ev.newValue) return
  const latest = parseSave(ev.newValue)
  if (!latest) return
  if (sailing) {
    location.reload()
    return
  }
  autoNext = false
  dismissMethod()
  popup.close()
  resetHelp()
  cursor = -1
  blockUndo = []
  data = latest
  adventure?.refresh()
  material = 0
  render()
  tell('已同步另一个窗口的进度。')
})

buildUI()
tools()
const playtime = playtimePanel(() => adventure?.pause())
const openBoat = (house: boolean) => {
  building = house
  if (!boatReady) {
    launch(view())
    boatReady = true
  }
  render()
}
adventure = startAdventure({
  data: () => data,
  store,
  note,
  ferry: openBoat,
  settings: help,
  paused: () => playtime.dialog.open,
  mute: () => act('sound'),
})
render()
store()
$('#boot').remove()
if (
  import.meta.env.PROD &&
  location.protocol !== 'file:' &&
  !document.querySelector('meta[name="haihe-share"]') &&
  'serviceWorker' in navigator
) {
  void navigator.serviceWorker.register('./sw.js').catch(() => {})
}
