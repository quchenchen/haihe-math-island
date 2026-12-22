import './adventure.css'
import { dailyBoard } from './daily/panel'
import { cards, delivered, dueList, required, routes, runTotal, nextLetter } from './daily/route'
import { harborBoard, invitation } from './harbor/board'
import { mountPlanner, isOccupied } from './harbor/planner'
import { newLog, totals } from './harbor/learning'
import.meta.glob('./harbor/*.css', { eager: true })
import { book, tasks, activities } from './methods/catalog'
import { dismissMethod, showMethod, methodButton, reflect, methodOpen } from './methods/panel'
import { TRIPS } from './game'
import { schedules } from './dispatch'
import { pancake } from './jobs/pancake'
import { lookout } from './jobs/lookout'
import { mirror } from './jobs/mirror'
import { mosaic, gate, bridge } from './jobs/wharf'
import { wharf, claimWharf, nextTrip } from './progress'
import {
  createElement,
  type IconNode,
  Sparkles,
  Backpack,
  BookOpen,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Construction,
  Eye,
  Flag,
  Gift,
  Hammer,
  House,
  Landmark,
  Layers3,
  Lightbulb,
  Map,
  MapPin,
  Medal,
  Minus,
  Moon,
  Navigation,
  Package,
  Plus,
  RotateCcw,
  Settings,
  Ship,
  Signpost,
  Star,
  Sun,
  TentTree,
  Trees,
  Undo2,
  Volume2,
  VolumeX,
  Wheat,
  X,
  ArrowUp,
  ArrowRight,
  Mail,
  ChartNoAxesColumn,
  BadgeCheck,
  CookingPot,
  Timer,
  Footprints,
  Crown,
  Magnet,
  Palette,
  FerrisWheel,
  Blocks,
  FlipHorizontal2,
  Triangle,
  DoorOpen,
} from 'lucide'
import type { Job, Maker } from './jobs/types'
import { lights, offsets, report, sizes, reviewList, win, seedNext, newProgress, recipes, craft } from './progress'
import { places, starRoute } from './city'
import { roam } from './roam'
import { extra, extraNames } from './bonus'
import { names, paints } from './world'
import type { Save } from './save'

const chapters = [
  '万以上数的认识',
  '角的度量',
  '多位数乘两位数',
  '加法模型和乘法模型',
  '平行四边形和梯形',
  '条形统计图',
]
const glyphs = [
  Landmark,
  Lightbulb,
  Package,
  CookingPot,
  Wheat,
  ChartNoAxesColumn,
  Compass,
  Gift,
  Construction,
  FerrisWheel,
]
const wharfNames = ['立体迷阵', '海河建筑师', '煎饼小掌柜', '百格调色盘', '三道机关门', '拉索三角桥']
const wharfIcons = [Blocks, FlipHorizontal2, CookingPot, Palette, DoorOpen, Triangle]
const wharfDetails = [
  '旋转积木，拼三视图',
  '补齐对称，再平移',
  '两格锅，怎样用时最短',
  '给码头画一面小数彩窗',
  '分配律和混合运算',
  '定桥塔，挑第三条边',
]
const steps = ['动手试', '找错处', '独立挑战']
const packs = ['bank', 'light', 'cargo', 'shop', 'farm', 'port']
const jobs = import.meta.glob('./jobs/*.ts', { eager: true }) as Record<string, Record<string, unknown>>
import.meta.glob('./jobs/*.css', { eager: true })
const groupNames = (s: number) => jobs['./jobs/' + packs[s] + '.ts'][packs[s] + 'Groups'] as string[]
function makeJob(n: number, seed: number) {
  const [s, g, stage] = parts(n)
  return (jobs['./jobs/' + packs[s] + '.ts'][packs[s]] as Maker)(g, stage, seed)
}
function parts(n: number) {
  const s = offsets.reduce((a, b, i) => (b <= n ? i : a), 0)
  return [s, Math.floor((n - offsets[s]) / 3), n % 3]
}
const icon = (node: IconNode, s = 22) =>
  createElement(node, { width: s, height: s, 'stroke-width': 2.45, 'aria-hidden': 'true' }).outerHTML
const button = (act: string, node: IconNode, label: string, cls = 'is-button', compact = false) =>
  `<button class="${cls}" data-do="${act}" aria-label="${label}" title="${label}">${icon(node)}${compact ? '' : '<span>' + label + '</span>'}</button>`
const raw = (act: string, inner: string, cls = 'is-button') =>
  `<button data-do="${act}" class="${cls}">${inner}</button>`
const res = ['木头', '石料', '星砂'],
  gems = [Trees, Box, Star]
const banner = (text: string) => `<div class="speech"><img src="./gull.svg" alt=""> <span>${text}</span></div>`
type Api = {
  data: () => Save
  store: () => void
  note: (key: number, length?: number, delay?: number) => void
  ferry: (house: boolean) => void
  settings: () => void
  paused: () => boolean
  mute: () => void
}
export function startAdventure(api: Api) {
  const root = document.createElement('section')
  root.id = 'island'
  root.innerHTML = `
    <canvas id="walk" aria-label="海河广场。拖动画面转向，点地面行走"></canvas>
    <button id="dy-tag" data-do="mailbox" hidden></button>
    <div id="dy-nav" hidden>
      <button data-do="home">${icon(ChevronLeft, 18)}广场</button>
      <button data-do="postmap">${icon(Map, 21)}<span><b id="dy-place"></b><small id="dy-island-score"></small></span></button>
      <button data-do="buddies">${icon(Sparkles, 18)}伙伴</button>
    </div>
    <nav id="dy-flight" aria-label="切换邮岛或收信" hidden>
      <button data-do="airprev" aria-label="上一岛">${icon(ChevronLeft)}</button>
      <button id="dy-read" data-do="letter">${icon(Mail)}<span></span></button>
      <button data-do="airnext" aria-label="下一岛">${icon(ChevronRight)}</button>
    </nav>
    <div class="world-tags">${places.map((p, i) => raw('site-' + i, '<i>' + icon(glyphs[i], 16) + '</i>' + (i === 6 ? '海鸥队长' : p.name), 'place-tag')).join('')}</div>
    <div class="sky-bar"><div class="is-title"><img src="./helm.svg" alt=""><strong>海河<span>数学</span>奇幻岛</strong></div>
    <div class="is-options">
      ${button('day', Moon, '切换到夜晚', 'is-icon', true)}${button('view', Eye, '切换视角', 'is-icon', true)}
      ${button('sound', Volume2, '音效', 'is-icon', true)}${button('settings', Settings, '设置与存档', 'is-icon', true)}
    </div></div>
    <button class="story-strip" data-do="quest"></button>
    <div class="dy-quick"><button class="dy-start" data-do="daily">${icon(Mail, 18)}<b>今日闯关</b></button>
    <button class="hr-dock" data-do="orders">${icon(Construction, 18)}<b>造城</b></button></div>
    <div id="race-bar" hidden><div id="race-pointer">${icon(Navigation, 24)}</div><span></span>${button('stop-race', X, '结束寻星', '', true)}</div>
    <div id="is-toast" role="status" hidden></div>
    <div id="joystick" role="group" aria-label="拖动摇杆行走"><div></div></div>
    <div class="is-actions">
      ${button('map', Map, '地图', 'tab-gold')}${button('bag', Backpack, '背包')}${button('builder', Hammer, '建造')}${button('journal', BookOpen, '手册')}${button('ferry', Ship, '摆渡')}
    </div>
    <div id="touch-help"></div>
    ${button('jump', ArrowUp, '跳跃', 'jump-btn')}
    <button id="context-btn" data-do="near"></button>`
  document.body.append(root)
  const panel = document.createElement('dialog')
  panel.id = 'atlas'
  document.body.append(panel)
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
  const get = () => api.data().adventure ?? (api.data().adventure = newProgress())
  const persist = () => api.store()
  const live = () => document.body.classList.contains('roaming')
  const top = () => live() && !api.paused() && !methodOpen() && !panel.open && !$<HTMLDialogElement>('#popup').open
  let toastTimer = 0,
    contact = -1,
    racing = false,
    runStep = 0,
    activeJob = -1,
    lastGroup = 0
  let check: (() => true | string) | undefined
  let challenge: Job | undefined
  let help = 0,
    fails = 0,
    lastResult = '',
    taskDone = false
  let material = 0,
    selected = -1
  let edits: { i: number; prev: number[] }[] = []
  function say(text: string, ms = 2600) {
    const t = $('#is-toast')
    clearTimeout(toastTimer)
    t.textContent = text
    t.hidden = false
    toastTimer = window.setTimeout(() => (t.hidden = true), ms)
  }
  function fanfare() {
    ;[523, 659, 784, 1046].forEach((k, i) => api.note(k, 0.29, i * 0.09))
  }
  let skyIsland = -1,
    skyCard = -1,
    skyResume = false
  const rig = roam($<HTMLCanvasElement>('#walk'), {
    get,
    save: persist,
    active: top,
    say,
    arrival: (i) => openPlace(i),
    island: (day, i, near) => {
      skyIsland = day
      skyCard = i
      root.classList.toggle('dy-air', day >= 0)
      $('#dy-nav').hidden = $('#dy-flight').hidden = day < 0
      if (day < 0) return
      const log = get().daily
      const done = log ? runTotal(log) : 0
      skyResume = !!log && (done === required || delivered(log, i))
      $('#dy-place').textContent = '第 ' + (day + 1) + ' 岛 · ' + routes[day].name
      $('#dy-island-score').textContent = '邮路图 · 全卷 ' + done + '/' + required
      const card = cards[i]
      const iconName = log && delivered(log, i) ? Check : card.optional ? Star : Mail
      $('#dy-tag').innerHTML = icon(iconName, 16) + (card.step + 1) + ' 号信箱'
      $('#dy-read span').textContent = skyResume
        ? done === required
          ? '查看通关纪念'
          : '继续闯关 · ' + cards[nextLetter(log!)].label
        : (near ? '收信' : card.optional ? '选做' : '接题') + ' · ' + card.label
    },
    near: (i) => {
      contact = i
      context()
    },
    pick: (i) => {
      api.note(660 + i * 138, 0.2)
      say('捡到' + res[i] + ' +1', 1100)
      strip()
    },
    route: (step, time) => {
      const bar = $('#race-bar')
      if (step !== runStep) {
        api.note(740 + step * 41, 0.17)
        runStep = step
      }
      racing = step >= 0 && step < starRoute.length
      bar.hidden = !racing
      bar.querySelector('span')!.textContent =
        '追星 ' + step + ' / ' + starRoute.length + '　' + time.toFixed(1) + ' 秒'
      $('.story-strip').hidden = racing
      $('.dy-quick').hidden = racing
      context()
      if (step === starRoute.length) {
        fanfare()
        sheet(
          '星环追逐赛',
          `<div class="big-prize">${icon(Medal, 48)}</div><h3 class="congrats">${time.toFixed(2)} 秒 · 星砂 +4</h3>
        ${banner('这次穿过了全部 9 个星环！个人最佳 ' + (get().best / 100).toFixed(2) + ' 秒。材料也重新出现了。')}
        <div class="is-row">${button('close', MapPin, '继续探索')}${button('start-race', Timer, '再跑一次', 'is-primary')}</div>`,
        )
      }
    },
  })
  function context() {
    const el = $('#context-btn')
    if (racing) {
      el.hidden = true
      return
    }
    el.hidden = contact < 0
    if (contact >= 0) el.innerHTML = icon(Signpost, 19) + ' 和' + places[contact].person + '交谈'
  }
  function setIcon(act: string, iconName: IconNode, label: string) {
    const el = $<HTMLButtonElement>('#island [data-do="' + act + '"]')
    el.innerHTML = icon(iconName)
    el.setAttribute('aria-label', label)
    el.title = label
  }
  function strip() {
    const p = get(),
      total = lights(p).filter(Boolean).length
    const done = p.marks.filter((m) => m.wins).length
    $('.story-strip').innerHTML =
      `<span>${icon(Star, 19)} ${p.bag[2]}</span><i></i><b><span>${p.bonus[3] ? '灯会开幕' : total === 6 ? '开启宝岛' : '点亮航灯'}</span> ${total} / 6</b>${icon(ChevronRight, 16)}`
    $('.story-strip').setAttribute('aria-label', '航灯任务 ' + total + ' / 6，已完成 ' + done + ' 项')
    const backlog = p.harbor ? totals(p.harbor.log).retry : 0
    $('.hr-dock b').textContent = backlog ? '复练 ' + backlog : '造城接单'
    const missed = reviewList(p).length + backlog + (p.daily ? dueList(p.daily).length : 0)
    const log = $('#island [data-do=journal]')
    log.querySelector('.bubble-dot')?.remove()
    if (missed) log.insertAdjacentHTML('beforeend', '<small class="bubble-dot">' + missed + '</small>')
    setIcon('day', p.day ? Moon : Sun, p.day ? '切换到夜晚' : '切换到白天')
    setIcon('sound', api.data().sound ? Volume2 : VolumeX, api.data().sound ? '关闭音效' : '开启音效')
  }
  function enter() {
    document.body.classList.add('roaming')
    rig.update(true)
    strip()
    context()
    if (
      skyIsland < 0 &&
      !get().marks.some((m) => m.wins) &&
      !get().harbor?.log.count &&
      !get().daily?.marks.some((m) => m.won)
    ) {
      $('#touch-help').textContent = rig.flat ? '点地面行走，点站名接任务' : '拖动摇杆行走 · 点站名接任务'
      setTimeout(() => ($('#touch-help').textContent = ''), 6500)
    }
  }
  function hide() {
    panel.close()
    rig.stop()
    rig.write()
    if (racing) rig.race(false)
    document.body.classList.remove('roaming')
  }
  function close() {
    panel.close()
  }
  function sheet(title: string, body: string, back = '', cls = '') {
    rig.stop()
    if (!panel.open && live()) rig.write()
    panel.className = cls
    const heading = back ? button(back, ChevronLeft, '返回', 'mini-icon', true) : ''
    panel.innerHTML = `<div class="atlas-inner"><div class="atlas-title">${heading}<h2>${title}</h2>${button('close', X, '关闭', 'mini-icon', true)}</div>${body}</div>`
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
  }
  function map() {
    const p = get()
    sheet(
      '海河探险地图',
      `
      <div class="is-progress">${icon(Star, 20)} <b>航灯 ${lights(p).filter(Boolean).length} / 6</b><span>每组任选一项，点亮本站</span></div>
      ${invitation(p.harbor?.log)}<div class="site-grid">${chapters
        .map((ch, i) => {
          const r = report(p, i)
          return raw(
            'site-' + i,
            `<span class="tile-icon" style="--paint:${places[i].color}">${icon(glyphs[i], 26)}</span>
        <b>${places[i].name}</b><small>${ch}</small><span class="tile-meter"><i style="width:${(r.done / (sizes[i] * 3)) * 100}%"></i></span>
        <em>${r.lit ? '已点亮　' : ''}${r.done} / ${sizes[i] * 3} 项</em>`,
            'site-card',
          )
        })
        .join(
          '',
        )}</div><div class="is-row quick">${button('extra', Gift, '寻宝')}${button('race', Timer, '追星赛')}${button('home', Compass, '回广场')}</div>
      <button class="arcade-link" data-do="wharf">${icon(FerrisWheel, 24)} <b>游乐码头</b><span>6 种拓展玩法</span>${icon(ChevronRight, 17)}</button>
      <div class="is-row quick">${button('ferry', Ship, '摆渡船')}${button('house', House, '船屋')}${button('builder', Hammer, '工地')}</div>
    `,
    )
  }
  function openPlace(s: number) {
    if (racing) rig.race(false)
    if (s >= places.length) {
      daily.letter(s - places.length)
      return
    }
    if (s === 6) {
      guide()
      return
    }
    if (s === 7) {
      extraMenu()
      return
    }
    if (s === 8) {
      builder()
      return
    }
    if (s === 9) {
      wharfMenu()
      return
    }
    rig.go(s)
    const p = get(),
      r = report(p, s)
    sheet(
      places[s].name,
      `<div class="station-intro" style="--paint:${places[s].color}">
      <i>${icon(glyphs[s], 32)}</i><div><b>${places[s].person} · ${chapters[s]}</b><p>${places[s].story}</p></div>
      </div><div class="is-progress">${icon(Lightbulb, 19)} <b>${r.lit ? '本站航灯已点亮' : '每组至少完成一项'}</b><span>${r.done} / ${sizes[s] * 3} 项</span></div>
      <div class="groups-list">${groupNames(s)
        .map((name, g) => {
          const start = offsets[s] + 3 * g
          return `<div class="group-line"><strong>${g + 1}　${name}${r.groups[g].mastered ? icon(BadgeCheck, 16) : ''}</strong><div>
        ${steps
          .map((stage, j) => {
            const m = p.marks[start + j]
            return raw(
              'task-' + (start + j),
              (m.wins > 0 ? icon(Check, 14) : '') + stage,
              'stage' + (m.wins ? ' earned' : '') + (m.retry ? ' retry' : ''),
            )
          })
          .join('')}</div></div>`
        })
        .join('')}</div><div class="is-row">
      ${button('close', Footprints, '在这里逛逛')}${s === 5 ? button('ferry', Ship, '开船接人', 'is-primary') : button('recommend-' + s, Flag, '接个委托', 'is-primary')}</div><button class="hr-link" data-do="sector-${s}">${icon(Hammer, 18)}<b>造城工程单</b><span>练这一站的重点</span>${icon(ChevronRight, 16)}</button>`,
      'map',
    )
  }
  function guide() {
    const n = lights(get()).filter(Boolean).length
    sheet(
      '海鸥队长的委托',
      `
      ${banner(n === 6 ? '六盏灯都亮了！跨过摩天轮下的大桥，宝箱就在河对岸。' : '今晚要办海河灯会。请你拜访六位伙伴，帮他们解决难题，把跨河大桥的灯点亮。')}
      ${invitation(get().harbor?.log)}<ul class="is-list">
        <li><b>点站名，或者打开地图</b>。每站有四到五组委托，每组都完成一项，就能点亮这站的灯。</li>
        <li>走近发光的材料自动捡取，在背包里合成装备。想跑快一点，先做一双疾风靴。</li>
        <li>手册里藏着需要再试的委托。卡住可以看提示，奖励照拿。</li>
        <li>想盖桥、烙饼、拼积木？打开地图去游乐码头，六个游戏随便挑。</li>
      </ul>
      <div class="is-row">${button('race', Timer, '去追星')}${button(n === 6 ? 'extra' : 'map', Compass, n === 6 ? '上宝岛' : '选一站', 'is-primary')}</div>
      <p class="is-fine">点地面移动，拖动画面转向。电脑可用 WASD 行走，J / L 转向，空格跳跃，E 交谈。</p>`,
    )
  }
  function wharfMenu() {
    const state = wharf(get()),
      count = state.clears.filter(Boolean).length
    rig.go(9)
    sheet(
      '游乐码头',
      `
      <div class="is-progress">${icon(FerrisWheel, 22)}<b>拓展游戏　${count} / 6</b><span>不限时，随时重玩</span></div>
      <div class="site-grid">${wharfNames.map((title, i) => raw('play-' + i, `<span class="tile-icon" style="--paint:${places[i].color}">${icon(wharfIcons[i], 24)}</span><b>${title}</b><small>${wharfDetails[i]}</small><em>${state.clears[i] ? '完成 ' + state.clears[i] + ' 次 · 换一题' : '首次完成获 5 颗星砂'}</em>`, 'site-card')).join('')}</div>
      <p class="is-fine">这里可以尝试新知识，不计入六站掌握进度。完成百格调色盘后，你的彩窗就会挂到码头。</p>
      <div class="is-row">${button('map', Map, '回地图')}${button('close', Eye, '看看码头', 'is-primary')}</div>
    `,
      'map',
    )
  }
  function task(id: number) {
    activeJob = id
    const p = get(),
      isExtra = id >= 84
    const [s, g, stage] = parts(id)
    const m = p.marks[id]
    const arcade = id >= 88
    if (arcade) {
      const state = wharf(p),
        k = id - 88,
        seed = state.clears[k] + 1
      challenge = [
        lookout,
        mirror,
        pancake,
        (n: number) => mosaic(n, (tiles) => (state.tiles = tiles)),
        gate,
        bridge,
      ][k](seed)
    } else challenge = isExtra ? extra(id - 84) : makeJob(id, m.seed)
    const topLabel = arcade
      ? '游乐码头 · 拓展游戏'
      : isExtra
        ? '灯会支线'
        : places[s].name + ' · ' + groupNames(s)[g] + ' · ' + steps[stage]
    if (!isExtra) {
      p.last = id
      lastGroup = s
      persist()
    }
    help = fails = 0
    lastResult = ''
    taskDone = false
    sheet(
      challenge.title,
      `
      <div class="task-route">${icon(Flag, 16)}<span>${topLabel}</span>${methodButton('method')}</div>
      <p class="is-prompt">${challenge.prompt}</p>
      <div id="task-body"></div>
      <div id="task-message" role="status" hidden></div>
      <div class="is-row task-foot">
      ${button('hint', Lightbulb, '提示', 'is-button gold')}
      ${button('redo', RotateCcw, '重置操作', 'mini-icon', true)}
      ${button('check', Check, '交给伙伴', 'is-primary')}</div>`,
      arcade ? 'wharf' : isExtra ? 'extra' : 'site-' + s,
      'is-task',
    )
    check = challenge.mount($('#task-body'))
  }
  function feedback(msg: string, tone = '') {
    const f = $('#task-message')
    f.hidden = false
    f.innerText = msg
    f.className = tone
    requestAnimationFrame(() => {
      if (panel.open && f.isConnected && f.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom - 50)
        panel.scrollTop = panel.scrollHeight
    })
  }
  function assist() {
    const m = get().marks[activeJob]
    if (!m || m.assisted) return
    m.assisted = m.retry = true
    persist()
    strip()
  }
  function method() {
    if (!challenge) return
    const m = get().marks[activeJob]
    showMethod(tasks[activeJob], challenge.title, {
      onReveal: !taskDone && m && !m.assisted && !m.tried ? assist : undefined,
      summary: taskDone ? challenge.why : undefined,
      returnLabel: taskDone ? '返回通关页' : '回去试试',
    })
  }
  function hint() {
    if (!challenge || taskDone) return
    assist()
    feedback(challenge.hints[Math.min(help, 1)], 'tip')
    help++
  }
  function submit() {
    if (!challenge || !check || taskDone) return
    const result = check(),
      p = get(),
      id = activeJob,
      m = p.marks[id]
    if (result !== true) {
      const body = $('#task-body')
      const signature =
        body.innerHTML +
        Array.from(body.querySelectorAll('input'))
          .map((input) => input.value)
          .join(',')
      if (lastResult !== signature || !fails) {
        fails++
        lastResult = signature
        if (m) {
          m.tried = m.retry = true
          m.misses = Math.min(1000000, m.misses + 1)
          persist()
          strip()
        }
      }
      const step = fails >= 2 ? 1 : 0
      feedback(result + (step ? '\n小海鸥提醒你，' + challenge.hints[0] : ''), 'oops')
      if (step)
        $('#task-message').insertAdjacentHTML(
          'beforeend',
          '<div class="think-next">' + methodButton('method', '跟着思路再试') + '</div>',
        )
      api.note(330)
      return
    }
    taskDone = true
    let msg = '',
      other = '',
      info = ''
    if (id >= 88) {
      const prize = claimWharf(p, id - 88)
      msg = wharfNames[id - 88] + ' · 成功！'
      info =
        '<div class="reward-note">' +
        icon(Star, 18) +
        ' 星砂 +' +
        prize +
        ' · 第 ' +
        wharf(p).clears[id - 88] +
        ' 次完成</div>'
      other =
        id === 91
          ? button('close', Eye, '去看彩窗', 'is-primary')
          : button('task-' + id, RotateCcw, '换一题', 'is-primary')
    } else if (!m) {
      const j = id - 84
      if (!p.bonus[j]) p.bag[2] = Math.min(1000000, p.bag[2] + 5)
      msg = p.bonus[j] ? '再次完成！' : '星砂 +5'
      p.bonus[j] = true
      other = button('extra', Gift, '继续寻宝', 'is-primary')
    } else {
      const [s, g] = parts(id),
        prev = report(p, s),
        was = prev.lit
      const before = p.marks.filter((mark) => mark.wins > 0).length
      const { clean, drop } = win(p, id)
      if (!was && report(p, s).lit) msg = places[s].name + '的航灯亮了！'
      else msg = clean ? '独立完成！' : '委托完成！'
      info =
        '<div class="reward-note">' +
        icon(Star, 18) +
        ' 星砂 +' +
        drop +
        '　' +
        res[id % 2] +
        ' +2' +
        (!clean ? ' · 已加入复习' : '') +
        '</div>'
      if (!prev.groups[g].mastered && report(p, s).groups[g].mastered)
        info += '<p class="new-pet">新掌握 · ' + groupNames(s)[g] + '！你已经能在不同情境里独立解决了。</p>'
      if (before === 0 && !p.harbor?.log.count)
        info += '<p class="new-pet">小橘猫来找你啦！回到岛上，它会跟着你一起探索。</p>'
      const lit = !was && report(p, s).lit
      if (lit)
        info +=
          '<p class="new-pet">一面金旗升起了！' +
          (lights(p).every(Boolean) ? '大桥已通，去星灯宝岛打开宝箱吧。' : '去点亮下一盏航灯吧。') +
          '</p>'
      other =
        before === 0
          ? button('close', Footprints, '去看小猫', 'is-primary')
          : lit
            ? button(lights(p).every(Boolean) ? 'vault' : 'map', Map, '继续探险', 'is-primary')
            : button('continue-' + id, ArrowRight, '下个委托', 'is-primary')
    }
    fanfare()
    persist()
    strip()
    rig.update()
    if (id === 87) {
      p.day = false
      persist()
      strip()
      rig.update()
      msg = '海河灯会开幕！'
      other = button('home', Sparkles, '回广场赏灯', 'is-primary')
    }
    sheet(
      msg,
      `
      <div class="big-prize">${icon(!m ? Gift : Star, 48)}</div>${info}
      ${banner(challenge.why)}
      ${reflect(tasks[id], 'method')}
      <div class="is-row">${button(m ? 'site-' + lastGroup : id >= 88 ? 'wharf' : 'map', Compass, m ? '换个任务' : id >= 88 ? '游乐码头' : '回地图')}${other}</div>
      ${m ? raw('task-' + id, m.retry ? '换题自己试' : '再来一次', 'replay-link') : ''}`,
      '',
      'is-success',
    )
  }
  // Keep the book outside active tasks: browsing never alters a mark or generates a new puzzle.
  function entryLabel(id: number) {
    if (id < 84) {
      const [s, g, j] = parts(id)
      return groupNames(s)[g] + ' · ' + steps[j]
    }
    if (id < 88) return extraNames[id - 84]
    if (id < 94) return wharfNames[id - 88]
    if (id < 100) return '第 ' + (id - 93) + ' 趟 · ' + TRIPS[id - 94].title
    if (id < 106)
      return (
        '客流图 ' +
        (id - 99) +
        ' · ' +
        ['比增加', '比下午', '比总数'][['rise', 'afternoon', 'sum'].indexOf(schedules[id - 100].kind)]
      )
    return activities[id - 106].label
  }
  function collection() {
    const sections = [
      ...chapters.map((ch, i) => places[i].name + ' · ' + ch),
      '寻宝与灯会',
      '游乐码头',
      '摆渡船',
      '派出加班船',
      '探索与建造',
    ]
    const from = [...offsets, 84, 88, 94, 100, 106, book.length]
    const glyph = [...glyphs.slice(0, 6), Gift, FerrisWheel, Ship, ChartNoAxesColumn, Hammer]
    const html = sections.map((title, i) => {
      const cards = book.slice(from[i], from[i + 1]).map((card, j) => {
        const id = from[i] + j
        return raw(
          'read-' + id,
          '<small>' +
            entryLabel(id).replace(' · ', '<br>') +
            '</small><span>' +
            card.name +
            '</span>' +
            icon(ChevronRight, 16),
          'idea-entry',
        )
      })
      return (
        '<details class="ideas-section" name="book-section"><summary>' +
        icon(glyph[i], 20) +
        title +
        icon(ChevronRight, 18) +
        '</summary>' +
        cards.join('') +
        '</details>'
      )
    })
    sheet(
      '解题方法册',
      '<p class="is-fine">挑一种方法，先想怎么做，再点开例子对照。这里只看思路，不改闯关记录。</p>' + html.join(''),
      'journal',
    )
  }
  function journal() {
    const p = get(),
      reviews = reviewList(p),
      done = p.marks.filter((m) => m.wins > 0).length
    const mastered = sizes.reduce((n, _, i) => n + report(p, i).mastered, 0)
    sheet(
      '我的探险手册',
      `
      <div class="is-stats"><span><b>${done}/84</b>完成委托</span><span><b>${mastered}/28</b>掌握题型</span><span><b>${reviews.length}</b>待复习</span></div>
      <button class="hr-link" data-do="daily">${icon(Mail, 20)}<b>今日闯关</b><span>全卷 ${p.daily ? runTotal(p.daily) : 0}/${required}</span>${icon(ChevronRight, 16)}</button>
      ${invitation(p.harbor?.log)}<button class="method-shelf" data-do="collection">${icon(BookOpen, 21)}解题方法册<span>按题型查方法</span>${icon(ChevronRight, 17)}</button>
      <h3 class="subtitle">小猫带路 · 这次可以玩</h3>
      <div class="mini-trip">${nextTrip(p)
        .map((id) => {
          const [s, g, j] = parts(id),
            again = p.marks[id].retry
          return raw(
            'suggest-' + id,
            `<i style="color:${places[s].color}">${icon(glyphs[s], 22)}</i><strong>${groupNames(s)[g]}</strong><span>${again ? '再试一次' : steps[j]}</span>${icon(ChevronRight, 16)}`,
            'trip-pick',
          )
        })
        .join('')}</div>
      ${
        reviews.length
          ? '<h3 class="subtitle">再试一次</h3><div class="retry-list">' +
            reviews
              .map((id) => {
                const [s, g, j] = parts(id)
                return raw(
                  'review-' + id,
                  groupNames(s)[g] + ' · ' + steps[j] + icon(ChevronRight, 16),
                  'mini-review',
                )
              })
              .join('') +
            '</div>'
          : banner('答错、看过做法或用过提示的任务会留在这里。换一道题独立完成后，才会移出复习单。')
      }
      <h3 class="subtitle">六站记录</h3>
      ${chapters
        .map((ch, i) => {
          const r = report(p, i)
          return raw(
            'site-' + i,
            `<i style="color:${places[i].color}">${icon(glyphs[i], 21)}</i><div><strong>${ch}</strong><small>${r.mastered} / ${sizes[i]} 组掌握 · ${r.done} 项完成</small></div>${r.lit ? icon(BadgeCheck, 21) : icon(ChevronRight, 18)}`,
            'record',
          )
        })
        .join('')}
      <p class="is-fine">同一组要独立做成“独立挑战”和另一种任务，并清完这一组的复习单，才算掌握。</p>
      <div class="is-row">${button('extra', Medal, '支线与徽章')}${button(p.last >= 0 ? 'task-' + p.last : 'map', Flag, '接着玩', 'is-primary')}</div>`,
    )
  }
  function bag() {
    const p = get()
    sheet(
      '冒险背包',
      `<div class="materials">${res.map((r, i) => '<span>' + icon(gems[i], 20) + r + ' <b>' + p.bag[i] + '</b></span>').join('')}</div>
    <div class="method-aux"><span>完成委托或跑完追星赛，地上的材料会重新出现。</span>${methodButton('tips-0', '合成思路')}</div>
    ${recipes
      .map(
        (recipe, i) => `<div class="recipe"><i>${icon([Footprints, Backpack, Magnet, Crown, Palette][i], 25)}</i>
    <div><b>${recipe.title}</b><small>${recipe.what}</small>${
      p.crafts[i]
        ? ''
        : '<em>' +
          recipe.need
            .map((v, j) => (v ? res[j] + ' ' + v : ''))
            .filter(Boolean)
            .join('　') +
          '</em>'
    }</div>
    ${raw('craft-' + i, p.crafts[i] ? (p.worn[i] ? '卸下' : '装备') : '合成', p.worn[i] ? 'is-button' : 'is-primary')}</div>`,
      )
      .join('')}
    <p id="bag-note" role="status"></p><div class="is-row">${button('builder', Hammer, '去建造')}${button('close', Compass, '继续探索', 'is-primary')}</div>`,
    )
  }
  function extraMenu() {
    const p = get(),
      lit = lights(p).every(Boolean)
    sheet(
      '星灯宝岛',
      `
    ${banner(lit ? '跨河大桥已开放！神秘宝箱就在摩天轮后面。' : '六盏航灯同时亮起，就能过桥开启灯会宝箱。现在也可以先完成三项支线。')}
    <div class="extra-options">${extraNames.map((title, i) => raw('extraTask-' + i, icon([Layers3, Map, TentTree, Gift][i], 23) + '<b>' + title + '</b>' + (p.bonus[i] ? icon(BadgeCheck, 20) : i === 3 && !lit ? '未解锁' : icon(ChevronRight, 18)), 'record')).join('')}</div>
    <h3 class="subtitle">收藏的徽章</h3>
    <div class="trophies">${[p.marks.some((m) => m.wins), p.best > 0, p.crafts.some(Boolean), lit, p.marks.every((m) => m.wins), p.bonus.every(Boolean)].map((a, i) => `<div class="${a ? 'got' : ''}">${icon([Flag, Timer, Hammer, Lightbulb, Medal, Crown][i], 26)}<small>${['初次委托', '追星达人', '小工匠', '六站点灯', '全 84 项', '支线全通'][i]}</small></div>`).join('')}</div>
    <div class="is-row">${button('map', Map, '探险地图')}${button(lit ? 'vault' : 'race', lit ? Gift : Timer, lit ? '去宝岛' : '去追星', 'is-primary')}</div>`,
      'journal',
    )
  }
  function harbor() {
    const p = get()
    return p.harbor ?? (p.harbor = { log: newLog(), districts: [] })
  }
  function boardFlight(i: number) {
    close()
    rig.fly(i)
  }
  const daily = dailyBoard({
    panel,
    sheet,
    get,
    fly: boardFlight,
    travel: (island) => {
      if (island !== skyIsland) rig.fly(island)
    },
    save: () => {
      persist()
      strip()
      rig.update()
    },
    notify: (ok) => (ok ? fanfare() : api.note(330)),
  })
  const orders = harborBoard({
    panel,
    sheet,
    harbor,
    plan: builder,
    save: () => {
      persist()
      strip()
      rig.update()
    },
    notify: (ok) => (ok ? fanfare() : api.note(330)),
  })
  function builder() {
    if (racing) rig.race(false)
    const { districts, log } = harbor(),
      { capacity, unlocked } = totals(log)
    sheet('海边工地', '<div id="hr-planner"></div>', 'orders', 'harbor-plan')
    mountPlanner($('#hr-planner'), {
      grid: get().builds,
      districts,
      capacity,
      mastered: unlocked,
      save: () => {
        edits = []
        selected = -1
        rig.update(true)
        persist()
        api.note(640, 0.16)
      },
      supply: (d) => orders.supply(d),
      study: () => orders.board(),
      view: () => action('visit'),
      manual: manualBuilder,
    })
  }
  function manualBuilder() {
    const p = get()
    const unlocked = (i: number) => i < 4 || api.data().completed[i - 4] || report(p, i - 4).done >= 1
    sheet(
      '自由搭建',
      `
      <div class="method-aux"><b>12 × 12　最高 7 层</b>${methodButton('tips-1', '建造思路')}</div>
      <div class="yard-map">${p.builds.map((stack, i) => raw('cell-' + i, stack.length ? String(stack.length) : '', 'yard-cell' + (i === selected ? ' aim' : ''))).join('')}</div>
      <div class="yard-controls">${button('take', Minus, '拆一层')}${button('buildUndo', Undo2, '撤销')}${button('lay', Plus, '放置', 'is-primary')}</div>
      <div class="yard-bricks">${paints.map((color, i) => `<button data-do="paint-${i}" title="${names[i]}" aria-label="${names[i]}" style="--mat:${color}" class="${material === i ? 'on ' : ''}${unlocked(i) ? '' : 'locked-brick'}"><i></i><small>${names[i]}</small></button>`).join('')}</div>
      <p class="is-fine" id="build-msg">先选格子，再点放置。数字表示层数。每站完成一项可解锁一种特别建材。</p>
      <div class="is-row">${button('house', House, '原来的船屋')}${button('visit', Eye, '看实景', 'is-primary')}</div>
    `,
      'builder',
      'build-site',
    )
    p.builds.forEach((stack, i) => {
      const b = $('[data-do="cell-' + i + '"]')
      if (isOccupied(p.harbor?.districts, i)) b.classList.add('hr-busy')
      if (stack.length) b.style.background = paints[stack[stack.length - 1]]
      b.setAttribute(
        'aria-label',
        '第' + (Math.floor(i / 12) + 1) + '排第' + ((i % 12) + 1) + '格，' + stack.length + '层',
      )
    })
  }
  function modify(act: string, n: number) {
    const p = get()
    const target = act === 'buildUndo' ? edits[edits.length - 1]?.i : act === 'cell' ? n : selected
    if (act !== 'paint' && target !== undefined && target >= 0 && isOccupied(p.harbor?.districts, target)) {
      if (act === 'cell') {
        selected = -1
        panel.querySelector('.yard-cell.aim')?.classList.remove('aim')
      }
      $('#build-msg').textContent = '这里有整栋建筑。返回海边工地，点它就能搬迁或改建。'
      return
    }
    if (act === 'paint') {
      if (n > 3 && !api.data().completed[n - 4] && report(p, n - 4).done === 0) {
        $('#build-msg').innerText = '在' + places[n - 4].name + '完成任一委托，或者完成第 ' + (n - 3) + ' 趟摆渡。'
        return
      }
      material = n
    } else if (act === 'cell') {
      selected = n
    } else if (act === 'buildUndo') {
      const edit = edits.pop()
      if (!edit) {
        $('#build-msg').textContent = '还没有需要撤销的操作。'
        return
      }
      selected = edit.i
      p.builds[selected] = edit.prev
    } else {
      const stack = p.builds[selected]
      if (!stack) {
        $('#build-msg').textContent = '先点一格，选个位置。'
        return
      }
      if (act === 'lay' && stack.length >= 7) {
        $('#build-msg').textContent = '这格已经达到 7 层。'
        return
      }
      if (act === 'take' && !stack.length) {
        $('#build-msg').textContent = '这格没有方块。'
        return
      }
      edits.push({ i: selected, prev: stack.slice() })
      if (edits.length > 150) edits.shift()
      if (act === 'lay') stack.push(material)
      else stack.pop()
    }
    const scroll = panel.scrollTop
    manualBuilder()
    panel.scrollTop = scroll
    if (act !== 'paint' && act !== 'cell') {
      rig.update(true)
      persist()
    }
    api.note(430 + n * 25 || 530, 0.12)
  }
  function race() {
    sheet(
      '星环追逐赛',
      `<div class="big-prize">${icon(Timer, 48)}</div>
      ${banner('跟着箭头，在岛上依次穿过 9 个金色星环。没有时间限制，跑完全程就能得到 4 颗星砂。')}
      <div class="method-aux"><span>先认方向，再挑路线。</span>${methodButton('tips-2', '寻星思路')}</div>
      <p class="is-fine">计时只在跑动场景进行。打开地图切换站点时会退出比赛。${get().best ? ' 个人最佳 ' + (get().best / 100).toFixed(2) + ' 秒。' : ''}</p>
      <div class="is-row">${button('close', ChevronLeft, '稍后再来')}${button('start-race', Flag, '起跑', 'is-primary')}</div>`,
      'quest',
    )
  }
  function action(code: string) {
    const [a, value] = code.split('-'),
      n = Number(value)
    const p = get()
    switch (a) {
      case 'close':
        close()
        break
      case 'day':
        p.day = !p.day
        strip()
        persist()
        rig.update()
        break
      case 'view': {
        const pov = rig.toggle()
        if (!rig.flat) say(pov ? '第一人称 · 拖动画面转向' : '第三人称 · 可以看到自己')
        break
      }
      case 'jump':
        rig.jump()
        break
      case 'quest':
        guide()
        break
      case 'daily':
        if (panel.open) daily.open()
        else boardFlight(daily.today())
        break
      case 'postmap':
        daily.open(skyIsland)
        break
      case 'buddies':
        daily.wardrobe(skyIsland)
        break
      case 'letter':
        if (skyResume && p.daily) {
          const next = nextLetter(p.daily)
          if (next === -1) daily.finish()
          else {
            boardFlight(cards[next].island)
            daily.letter(next)
          }
        } else daily.letter(skyCard)
        break
      case 'mailbox':
        daily.letter(skyCard)
        break
      case 'airprev':
      case 'airnext':
        boardFlight((skyIsland + routes.length + (a === 'airprev' ? -1 : 1)) % routes.length)
        break
      case 'post':
        daily.back()
        break
      case 'home':
        close()
        rig.go(6)
        break
      case 'map':
        map()
        break
      case 'journal':
        journal()
        break
      case 'site':
        openPlace(n)
        break
      case 'near':
        if (contact >= 0) openPlace(contact)
        break
      case 'settings':
        api.settings()
        break
      case 'sound':
        api.mute()
        strip()
        break
      case 'ferry':
      case 'house':
        hide()
        api.ferry(a === 'house')
        break
      case 'wharf':
        wharfMenu()
        break
      case 'play':
        task(88 + n)
        break
      case 'task':
        task(n)
        break
      case 'method':
        method()
        break
      case 'collection':
        collection()
        break
      case 'read':
        showMethod(book[n], entryLabel(n), { activity: n >= 106, returnLabel: '返回方法册' })
        break
      case 'tips':
        showMethod(activities[n].card, activities[n].label, { activity: true, returnLabel: '回去试试' })
        break
      case 'hint':
        hint()
        break
      case 'redo':
        task(activeJob)
        break
      case 'check':
        submit()
        break
      case 'suggest':
        rig.go(parts(n)[0])
        if (!p.marks[n].retry) {
          task(n)
          break
        }
      case 'review':
        if (p.marks[n].tried || p.marks[n].assisted) seedNext(p.marks[n])
        persist()
        task(n)
        break
      case 'continue': {
        const [s] = parts(n),
          start = offsets[s],
          size = sizes[s] * 3
        for (let j = 1; j <= size; j++) {
          const id = start + ((n - start + j) % size)
          if (!p.marks[id].wins) {
            task(id)
            return
          }
        }
        openPlace(s)
        break
      }
      case 'recommend': {
        let id = offsets[n]
        const groups = report(p, n).groups
        let g = groups.findIndex((item) => !item.count)
        if (g < 0) g = groups.findIndex((item) => item.count < 3)
        if (g >= 0) {
          id += g * 3
          while (p.marks[id].wins) id++
        } else {
          id += Math.floor(Math.random() * sizes[n] * 3)
        }
        task(id)
        break
      }
      case 'bag':
        bag()
        break
      case 'craft': {
        if (p.crafts[n]) p.worn[n] = !p.worn[n]
        else if (!craft(p, n)) {
          $('#bag-note').textContent =
            '还差 ' +
            recipes[n].need
              .map((x, j) => (x > p.bag[j] ? res[j] + ' ' + (x - p.bag[j]) : ''))
              .filter(Boolean)
              .join('、') +
            '。去岛上找材料吧。'
          return
        }
        fanfare()
        rig.update()
        persist()
        strip()
        bag()
        $('#bag-note').textContent = recipes[n].title + (p.worn[n] ? '已装备。' : '已收起。')
        break
      }
      case 'sector':
        orders.board(n)
        break
      case 'orders':
        if (racing) rig.race(false)
        orders.board()
        break
      case 'returnOrder':
        orders.back()
        break
      case 'builder':
        builder()
        break
      case 'cell':
      case 'lay':
      case 'take':
      case 'buildUndo':
      case 'paint':
        modify(a, n)
        break
      case 'visit':
        close()
        rig.go(8)
        say('这里是你的作品。滑动画面转向，点建造继续搭。')
        break
      case 'race':
        race()
        break
      case 'start':
        close()
        rig.race(true)
        break
      case 'stop':
        rig.race(false)
        break
      case 'extra':
        extraMenu()
        break
      case 'extraTask':
        if (n === 3 && !lights(p).every(Boolean)) {
          guide()
          break
        }
        task(84 + n)
        break
      case 'vault':
        close()
        rig.go(7)
        say('跨过大桥啦！点宝箱的站牌或与老船长交谈。')
        break
    }
  }
  function handle(ev: MouseEvent) {
    const el = (ev.target as Element).closest<HTMLButtonElement>('[data-do]')
    if (el?.dataset.do) {
      action(el.dataset.do)
      ev.stopPropagation()
    }
    if (ev.target === panel) panel.close()
  }
  root.addEventListener('click', handle)
  panel.addEventListener('click', handle)
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement && panel.classList.contains('is-task')) {
      e.preventDefault()
      submit()
    }
  })
  window.addEventListener('keydown', (e) => {
    if (!top() || e.repeat) return
    if (e.code === 'KeyM') skyIsland >= 0 ? daily.open(skyIsland) : map()
    if (e.code === 'KeyB') bag()
    if (e.code === 'KeyV') action('view')
  })
  enter()
  return {
    enter,
    live,
    pause: () => {
      if (!top()) return
      rig.stop()
      rig.write()
    },
    refresh: () => {
      dismissMethod()
      close()
      edits = []
      material = 0
      selected = -1
      strip()
      rig.update(true)
    },
    flat: rig.flat,
  }
}
