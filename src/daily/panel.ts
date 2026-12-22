import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleCheck,
  Lightbulb,
  ListChecks,
  Mail,
  PencilLine,
  RotateCcw,
  Send,
  Star,
  Trophy,
  Undo2,
  View,
  X,
  Feather,
  Navigation,
  Map,
} from 'lucide'
import type { Progress } from '../progress.ts'
import { emblems, icon, riverSky, stamp } from './art.ts'
import { makers } from './catalog.ts'
import {
  assist,
  cards,
  complete,
  deliver,
  dueList,
  delivered,
  focusIsland,
  islandDone,
  nextLetter,
  rerun,
  runTotal,
  mastered,
  newDaily,
  required,
  routes,
  stages,
  type DailyLog,
} from './route.ts'
import { scratchpad } from './pad.ts'
import { buddyNames, rewardGoal, unlocked } from './rewards.ts'
import { finale } from './finale.ts'
import { mountWardrobe } from './wardrobe.ts'
import.meta.glob('./*.css', { eager: true })

type Options = {
  panel: HTMLDialogElement
  sheet: (title: string, html: string, back?: string, cls?: string) => void
  get: () => Progress
  save: () => void
  notify: (correct: boolean) => void
  fly: (island: number) => void
  travel: (island: number) => void
}
const el = (action: string, body: string, style = 'is-button') =>
  `<button type="button" class="${style}" data-dy="${action}">${body}</button>`
const paperOrder =
  'f1a f1b f2 f3a f3b f4 f5 f6 f7 f8 f9 f10 c1 c2 c3 c4 c5 c6 k1a k1b k2a k2b k2c k2d d1 d2 w1 w2 w3 w4a w4b extra'.split(
    ' ',
  )
const groupNames: Record<string, string> = { f: '填空', c: '选择', k: '计算', d: '操作', w: '解决问题', e: '选做' }
const sub = (d: DailyLog, i: number) => {
  const m = d.marks[i]
  if (m.retry) return '再练练'
  if (mastered(m)) return '已掌握'
  if (m.solo) return '独立 1/2'
  return delivered(d, i) ? '已寄出' : cards[i].optional ? '选做' : ''
}
const reference = (i: number) => (cards[i].optional ? '选做题' : '原卷 ' + cards[i].source)
const kind = (v: number) => (v === 0 ? '原题' : '变式 ' + v)

export function dailyBoard({ panel, get, sheet, save, notify, fly, travel }: Options) {
  const log = () => get().daily ?? (get().daily = newDaily())
  let island = 0
  let returnTo: 'island' | 'book' | 'review' = 'island'
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => panel.querySelector<T>(selector)!
  const top = (element: HTMLElement) => {
    if (element.isConnected) element.scrollIntoView({ block: 'nearest' })
  }
  function today() {
    const fresh = !get().daily
    const d = log()
    if (fresh) save()
    return focusIsland(d)
  }
  function open(selected?: number) {
    const recommended = today()
    island = selected ?? recommended
    home()
  }
  function letter(i: number) {
    if (!cards[i]) return
    today()
    island = cards[i].island
    returnTo = 'island'
    play(i)
  }
  function wardrobe(selected?: number) {
    if (selected !== undefined) {
      today()
      island = selected
      returnTo = 'island'
    }
    const d = log()
    sheet('飞行伙伴', '<div id="dy-collection"></div>', 'post', 'dy-shell')
    mountWardrobe(find('#dy-collection'), d, (id) => {
      if (!unlocked(d, id)) return
      d.buddy = id
      save()
      wardrobe()
    })
  }
  function back() {
    if (returnTo === 'island') home()
    else book(returnTo === 'review')
  }
  function row(i: number, review = false) {
    const d = log(),
      card = cards[i],
      m = d.marks[i]
    const label = sub(d, i)
    return el(
      (review && m.won ? 'practice:' : 'task:') + i,
      `<span class="dy-badge" style="--seal:${routes[card.island].color}">${delivered(d, i) && !review ? icon(Check) : review ? icon(Undo2, 17) : card.optional ? icon(Star, 17) : card.step + 1}</span>
      <span class="dy-label"><b>${card.label}</b><small>${reference(i)}${review ? ' · ' + kind(m.won ? m.next : 0) : ''}</small></span>
      ${label ? '<small class="dy-state">' + label + '</small>' : ''}${icon(ChevronRight, 16)}`,
      'dy-row' + (delivered(d, i) ? ' dy-won' : '') + (m.retry ? ' dy-again' : ''),
    )
  }
  function home() {
    returnTo = 'island'
    const d = log(),
      current = focusIsland(d),
      r = routes[island]
    const due = dueList(d),
      local = stages(island)
    const left = local.filter((i) => !delivered(d, i))
    const stamps = routes.filter((_, n) => complete(d, n)).length
    const total = runTotal(d),
      next = nextLetter(d)
    const main =
      next < 0
        ? el('finish', '看通关纪念' + icon(Trophy, 17), 'is-primary')
        : left.length
          ? el('continue:' + left[0], (total ? '继续闯关' : '开始闯关') + icon(ArrowRight, 17), 'is-primary')
          : el('continue:' + next, '去第 ' + (current + 1) + ' 岛' + icon(ArrowRight, 17), 'is-primary')
    sheet(
      '今日闯关',
      `<div class="dy-home">
      <div class="dy-toolbar"><b>${icon(Mail, 17)}全卷进度</b>
      ${el('book', icon(ListChecks, 17) + '必做 ' + total + '/' + required, 'dy-link')}${el('album', icon(Trophy, 16) + '邮票 ' + stamps + '/8', 'dy-link')}</div>
      <nav class="dy-islands" aria-label="选择主题岛">${routes
        .map(
          (route, i) =>
            `<button data-dy="island:${i}" aria-label="第${i + 1}岛 ${route.name}" aria-pressed="${island === i}" class="${islandDone(d, i) ? 'dy-finished' : ''}">${i + 1}${islandDone(d, i) ? icon(Check, 12) : i === current ? '<i></i>' : ''}</button>`,
        )
        .join('')}</nav>
      <div class="dy-scene">${riverSky(island)}<div>
      <small>${island === current ? '全卷邮路' : '自由选关'}　·　第 ${island + 1} 岛</small><h3>${r.name}</h3>${main}
      </div></div>
      <div class="dy-caption"><b>${left.length ? '已投递 ' + (local.length - left.length) + ' / ' + local.length : '邮票已收集'}</b>
      <span>${left.length ? r.scene : '「' + r.stamp + '」已放进邮册。这一站的热气球升空啦！'}</span></div>
      ${due.length ? el('review', icon(RotateCcw, 17) + '有 ' + due.length + ' 封回信，换个角度再试试' + icon(ChevronRight, 17), 'dy-reminder') : ''}
      <div class="dy-stack">${cards.map((c, i) => (c.island === island ? row(i) : '')).join('')}</div>
      <div class="dy-links">${el('fly:' + island, icon(Navigation, 16) + '飞往本岛', 'dy-link')}${el('map', icon(Map, 16) + '群岛图', 'dy-link')}${el('buddies', icon(Feather, 16) + '伙伴 · ' + d.feathers.length, 'dy-link')}</div>
      ${island !== current ? el('island:' + current, '回到当前关卡', 'dy-link dy-center') : ''}
      <p class="dy-tip">一次闯遍 8 座岛。全卷 31 关必做、1 关选做，随时可以停下再继续。</p></div>`,
      '',
      'dy-shell',
    )
  }
  function chart() {
    const d = log()
    sheet(
      '星邮群岛',
      `<p class="dy-guide">点一座岛直接飞过去，或沿着桥走。每岛有 4 个信箱，看到金旗就说明这封信已经送达。</p>
      <div class="dy-chart">${[7, 6, 5, 4, 0, 1, 2, 3]
        .map((i) => {
          const r = routes[i]
          return `<button data-dy="fly:${i}" aria-current="${i === island}" style="--seal:${r.color}">
          <span>${icon(emblems[i], 25)}</span><small>第 ${i + 1} 岛</small><b>${r.name}</b>
          ${islandDone(d, i) ? icon(Check, 15) : ''}</button>`
        })
        .join('')}</div>
      <p class="dy-tip">靠近信箱或点「接题」就能读信。想要伙伴同行，试着独立完成同一关的两种变式。</p>
      ${el('home', icon(Mail) + '回到邮路', 'dy-link dy-center')}`,
      'post',
      'dy-shell',
    )
  }
  function book(review: boolean) {
    returnTo = review ? 'review' : 'book'
    const d = log(),
      due = dueList(d)
    const masteredCount = d.marks.filter((m, i) => !cards[i].optional && mastered(m)).length
    const items = review ? due : paperOrder.map((id) => cards.findIndex((c) => c.id === id))
    let previous = ''
    const lists = items
      .map((i) => {
        const group = groupNames[cards[i].id[0]]
        const heading = !review && previous !== group ? '<h3 class="dy-category">' + group + '</h3>' : ''
        previous = group
        return heading + row(i, review)
      })
      .join('')
    sheet(
      review ? '我的回信' : '全卷闯关册',
      `
      <div class="dy-switch">${el('book', '全卷索引', review ? 'is-button' : 'is-primary')}${el('review', '待复练 ' + due.length, review ? 'is-primary' : 'is-button')}</div>
      <p class="dy-guide">${review ? '先补做错或用过提示的题，再做今天到期的变式。独立答对两种变式，就能拿到掌握标记。' : '已掌握 ' + masteredCount + ' / ' + required + ' 关。点一关看原题，原题完成后可换两道变式。选做题单独记录。'}</p>
      <div class="dy-stack">${lists || '<p class="dy-guide">暂时没有待复练的题。已经寄出的信，随时可以打开试变式。</p>'}</div>
      ${el('home', icon(Mail) + '回到邮路', 'dy-link dy-center')}`,
      'daily',
      'dy-shell',
    )
  }
  function album() {
    const d = log()
    const count = routes.filter((_, n) => complete(d, n)).length
    sheet(
      '我的邮票册',
      `<div class="dy-album"><b>${count === 8 ? '八枚邮票集齐啦！' : '收集进度　' + count + ' / 8'}</b><p>完成一座岛的必做题，收一枚邮票，在岛上放飞一只热气球。点邮票去对应邮路。</p></div>
      <div class="dy-stamps">${routes.map((r, i) => el('island:' + i, stamp(i, complete(d, i)) + '<b>第 ' + (i + 1) + ' 岛</b><small>' + r.name + '</small>', 'dy-card')).join('')}</div>
      <p class="dy-tip">${d.marks.at(-1)?.won ? '电影票背面多了一颗加分星！' : '再试试第 8 岛的选做题，点亮加分星。'}</p>
      ${el('home', icon(Mail) + '回到邮路', 'dy-link dy-center')}`,
      'daily',
      'dy-shell',
    )
  }
  function finish() {
    const d = log()
    if (nextLetter(d) !== -1) return home()
    const bonus = delivered(d, required)
    const due = dueList(d).length
    const independent = d.marks.filter((m, i) => !cards[i].optional && mastered(m)).length
    returnTo = 'island'
    sheet(
      '全卷通关纪念',
      `<div id="dy-finale">${finale(bonus)}
      <div class="dy-totals">
      <b>必做 <strong>${required} / ${required}</strong></b>
      <b>选做 <strong>${bonus ? '已完成' : '可挑战'}</strong></b>
      <b>邮票 <strong>${routes.length} / ${routes.length}</strong></b>
      </div>
      <p class="dy-guide">已独立完成 ${independent} 关的两种变式。${due ? '有 ' + due + ' 封回信等你再试，先看看需要帮助的题吧。' : '想多练一练，可以从全卷索引任选一题试变式。'}</p>
      <div class="dy-actions">${el('album', icon(Mail, 16) + '看邮票')}${bonus ? el('buddies', icon(Feather, 18) + '选伙伴', 'is-primary') : el('continue:' + required, icon(Star, 17) + '挑战选做题', 'is-primary')}</div>
      <div class="dy-links">${el(due ? 'review' : 'book', due ? '我的回信' : '全卷索引', 'dy-link')}<button class="dy-link" data-do="home">回广场</button>${el('rerun', '再闯全卷', 'dy-link')}</div>
      <p class="dy-tip">再闯会从第一关开始。已拿到的奖品和掌握记录都会保留，首通奖励只发一次。</p>
      </div>`,
      'post',
      'dy-shell',
    )
  }
  function advance(i: number) {
    const target = cards[i]
    if (!target) return
    travel(target.island)
    letter(i)
  }
  function play(i: number, v = 0) {
    const d = log(),
      m = d.marks[i],
      card = cards[i]
    if (!card || !m || (v && !m.won)) return
    const q = makers[card.id](v)
    const r = routes[card.island]
    let hint = 0,
      wrong = 0,
      finished = false
    const change = m.won ? el(v ? 'task:' + i : 'practice:' + i, v ? '回原题' : '换一题', 'dy-link') : ''
    sheet(
      q.title,
      `
      <div class="dy-meta">${icon(emblems[card.island], 17)}第 ${card.island + 1} 岛 · ${reference(i)} <b>${kind(v)}</b>${change}</div>
      <p class="dy-prompt"></p>
      <div id="daily-body" data-question="${card.id}" data-version="${v}"></div>
      <div id="dy-pad" hidden></div>
      <div id="dy-feedback" role="status" hidden></div>
      <div id="dy-tools">
        <div class="dy-actions">${el('hint', icon(Lightbulb, 17) + '<span>提示</span>')}${el('draw', icon(PencilLine, 17) + '草稿')}${el('send', icon(Send, 18) + '寄出答案', 'is-primary')}</div>
        <div class="dy-below">${el('solve', icon(BookOpen, 16) + '解题思路', 'dy-link')}${el('restart', icon(RotateCcw, 15) + '重新试', 'dy-link')}</div>
      </div>
      <section id="dy-result" hidden></section>
      <section id="dy-method" hidden>
        <div class="dy-method-head">${icon(BookOpen)}<b>解题思路</b>${el('hide', '收起' + icon(X, 15), 'dy-link')}</div>
        <div class="dy-switch">${el('steps', '推荐方法')}${el('other', icon(View, 16) + '换个角度')}</div>
        <div class="dy-explain"></div>
      </section>
      `,
      'post',
      'dy-shell dy-playing',
    )
    find('.dy-prompt').textContent = q.prompt
    const body = find('#daily-body')
    const check = q.mount(body)
    const feedback = find('#dy-feedback'),
      method = find('#dy-method')
    function message(text: string, error = false) {
      feedback.hidden = false
      feedback.classList.toggle('dy-error', error)
      feedback.textContent = text
      top(find('.dy-actions'))
    }
    function help(mistake: boolean) {
      assist(m, v, mistake)
      save()
    }
    function explain(other: boolean) {
      if (!finished && method.hidden) help(false)
      method.hidden = false
      for (const [name, active] of [
        ['steps', !other],
        ['other', other],
      ] as const)
        find('[data-dy="' + name + '"]').setAttribute('aria-pressed', String(active))
      const box = find('.dy-explain')
      const head = document.createElement('strong')
      head.textContent = other ? '再想一种办法' : q.strategy
      const list = document.createElement(other ? 'div' : 'ol')
      for (const part of other ? [q.alternate] : q.steps) {
        const text = document.createElement(other ? 'p' : 'li')
        text.textContent = part
        list.append(text)
      }
      box.replaceChildren(head, list)
      if (!finished) box.insertAdjacentHTML('beforeend', '<small>看完回去动手试，之后用变式检验自己。</small>')
      top(method)
    }
    function submit() {
      if (finished) return
      const answer = check()
      if (answer !== true) {
        wrong++
        help(true)
        notify(false)
        message(answer + (wrong === 2 ? ' 点「解题思路」可以一步一步看。' : ''), true)
        return
      }
      finished = true
      const locked = buddyNames.map((_, n) => !unlocked(d, n))
      const { first, clean, stamp: earned, feather } = deliver(d, i, v)
      const newBuddy = buddyNames.filter((_, n) => locked[n] && unlocked(d, n)).join('、')
      const bag = get().bag
      const prize = first ? (card.optional ? 2 : i % 2) : -1
      if (prize >= 0) bag[prize] = Math.min(1000000, bag[prize] + (card.optional ? 2 : 1))
      if (earned) bag[2] = Math.min(1000000, bag[2] + 3)
      save()
      notify(true)
      feedback.hidden = true
      find('#dy-tools').hidden = true
      body.inert = true
      const result = find('#dy-result')
      const next = nextLetter(d, i),
        total = runTotal(d)
      const follow = dueList(d).find((n) => n !== i)
      const forward =
        returnTo === 'review'
          ? follow === undefined
            ? el('review', '查看回信', 'is-primary')
            : el('due:' + follow, '下一封回信', 'is-primary')
          : next < 0
            ? el('finish', '看通关纪念' + icon(Trophy, 17), 'is-primary')
            : el(
                'continue:' + next,
                (cards[next].island === card.island ? '下一关' : '去第 ' + (cards[next].island + 1) + ' 岛') +
                  icon(ArrowRight, 17),
                'is-primary',
              )
      const status = mastered(m)
        ? '两种变式都能独立解决了！'
        : !clean
          ? '已经寄出。再独立试一次变式吧。'
          : v
            ? '独立完成了一道变式！'
            : '信件送达！'
      const reward =
        (prize < 0 ? '' : ['木头 +1', '石料 +1', '星砂 +2'][prize]) +
        (earned ? '　星砂 +3' : '') +
        (feather ? '星羽 +1' : '')
      const tip = newBuddy
        ? '遇见了' + newBuddy + '！去选伙伴'
        : feather
          ? rewardGoal(d)
          : !mastered(m)
            ? m.solo
              ? '再独立完成另一种变式，就能拿星羽'
              : '独立答对两种变式，收集星羽邀请伙伴'
            : ''
      result.hidden = false
      result.innerHTML = `<div class="dy-success">${earned ? stamp(card.island, true) : icon(CircleCheck, 30)}<div>
        <strong>${earned ? '收到了「' + r.stamp + '」邮票！' : status}</strong>
        ${earned ? '<p>热气球升空了，回广场看看吧。</p>' : ''}<small>${reward}</small></div></div>
        ${tip ? el('buddies', icon(Feather, 16) + tip + icon(ChevronRight, 15), 'dy-prize') : ''}
        <div class="dy-meter"><span>全卷 ${total} / ${required}</span><i><b style="width:${(total / required) * 100}%"></b></i>${delivered(d, required) ? icon(Star, 16) : ''}</div>
        <p class="dy-why"></p>
        <div class="dy-actions">${el('practice:' + i, '试变式 ' + m.next)}${forward}</div>
        ${next < 0 && !delivered(d, required) ? el('continue:' + required, icon(Star, 15) + '接着做选做题', 'dy-link dy-center') : ''}
        ${earned ? '<button class="dy-link dy-center" data-do="home">回广场看热气球</button>' : '<button class="dy-link dy-center" data-do="close">继续探索</button>'}`
      find('.dy-why').textContent = q.why
      explain(false)
      top(result)
    }
    const pad = find('#dy-pad')
    const actions: Record<string, () => void> = {
      draw: () => {
        if (!pad.childElementCount) scratchpad(pad)
        pad.hidden = !pad.hidden
        find('[data-dy=draw]').setAttribute('aria-pressed', String(!pad.hidden))
        if (!pad.hidden) top(pad)
      },
      restart: () => play(i, v),
      hint: () => {
        if (hint === 2) return explain(false)
        help(false)
        message(q.hints[hint++])
        find('[data-dy=hint] span').textContent = hint === 1 ? '再提示' : '看步骤'
      },
      send: submit,
      solve: () => explain(false),
      steps: () => explain(false),
      other: () => explain(true),
      hide: () => {
        method.hidden = true
        top(finished ? find('#dy-result') : find('.dy-actions'))
      },
    }
    for (const [name, fn] of Object.entries(actions)) find('[data-dy="' + name + '"]').onclick = fn
    body.onkeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing || !(e.target instanceof HTMLInputElement)) return
      e.preventDefault()
      const inputs = Array.from(body.querySelectorAll<HTMLInputElement>('input:not(:disabled)')).filter(
        (t) => t.offsetHeight > 0,
      )
      const next = inputs[inputs.indexOf(e.target) + 1]
      if (next) next.focus()
      else submit()
    }
  }
  panel.addEventListener('click', (event) => {
    const target = (event.target as Element).closest<HTMLButtonElement>('[data-dy]')
    if (!target) return
    const [name, id] = target.dataset.dy!.split(':')
    const index = Number(id)
    switch (name) {
      case 'island':
        island = index
        home()
        break
      case 'home':
        home()
        break
      case 'map':
        chart()
        break
      case 'fly':
        fly(index)
        break
      case 'buddies':
        wardrobe()
        break
      case 'book':
        book(false)
        break
      case 'album':
        album()
        break
      case 'review':
        book(true)
        break
      case 'continue':
        advance(index)
        break
      case 'finish':
        finish()
        break
      case 'rerun':
        if (rerun(log())) {
          save()
          advance(0)
        }
        break
      case 'task':
        play(index)
        break
      case 'practice':
        play(index, log().marks[index].next)
        break
      case 'due':
        play(index, log().marks[index].won ? log().marks[index].next : 0)
        break
    }
  })
  return { open, back, today, letter, wardrobe, finish }
}
