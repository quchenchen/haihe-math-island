import {
  createElement,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Hammer,
  Flag,
  Lightbulb,
  Check,
  RotateCcw,
  TriangleAlert,
  type IconNode,
  Star,
  BadgeCheck,
  Ship,
  BookOpen,
} from 'lucide'
import {
  finish,
  lesson,
  markHelp,
  recommend,
  sectionOf,
  sections,
  starts,
  status,
  topics,
  totals,
  pennants,
  type Log,
} from './learning.ts'
import { supplyJob, supplyTopic } from './supply.ts'
import { services, type District } from './planner-model.ts'
import { orderJob, orderMethod } from './orders.ts'
import { methodButton, reflect, showMethod } from '../methods/panel.ts'

const icon = (shape: IconNode, n = 18) =>
  createElement(shape, { width: n, height: n, 'stroke-width': 2.4, 'aria-hidden': 'true' }).outerHTML
const btn = (action: string, name: string, shape: IconNode, cls = 'is-button') =>
  `<button type="button" class="${cls}" data-order="${action}">${icon(shape)}${name}</button>`
const tools = `<button data-order="plan" class="is-primary">${icon(Hammer)}去建造</button>`
const flagNames = ['数位', '角度', '乘法', '模型', '图形', '统计', '实践']
const paint = ['#277fbc', '#f1a12e', '#13887e', '#bf603f', '#649330', '#6964b7', '#b84976']
const signal = (n: number) => `<span class="hr-pennant level-${n}">${icon(Flag, 16)}</span>`
const note = (unlocked: number) =>
  unlocked < 1
    ? '验收 1 项解锁灯塔'
    : unlocked < 3
      ? '再验收 ' + (3 - unlocked) + ' 项解锁烟花台'
      : '灯塔和烟花台已解锁'
export function invitation(log?: Log) {
  const t = log && totals(log)
  return `<button class="hr-link" data-do="orders">${icon(Ship, 24)}<b>造城计划</b><span>${t?.retry ? '待复练 ' + t.retry + ' 项' : t?.done ? '已掌握 ' + t.mastered + ' / 34' : '做工程，建街区'}</span>${icon(ChevronRight)}</button>`
}
type Options = {
  panel: HTMLDialogElement
  sheet: (title: string, html: string, back: string, cls: string) => void
  harbor: () => { log: Log; districts: District[] }
  plan: () => void
  notify: (success: boolean) => void
  save: () => void
}
export function harborBoard({ panel, sheet, harbor, plan, save, notify }: Options) {
  let active = -1,
    fromPlanner = false
  let onPress: (a: string) => void = () => {}
  const pick = (s: string) => panel.querySelector<HTMLElement>(s)!
  panel.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-order]')
    if (!el || !panel.contains(el)) return
    e.stopPropagation()
    onPress(el.dataset.order!)
  })
  panel.addEventListener('keydown', (e) => {
    if (
      !panel.classList.contains('hr-order') ||
      e.key !== 'Enter' ||
      !(e.target instanceof HTMLInputElement) ||
      e.isComposing
    )
      return
    e.preventDefault()
    e.stopImmediatePropagation()
    onPress('check')
  })
  function board(expand = -1) {
    const { log, districts } = harbor(),
      t = totals(log)
    const flags = pennants(log)
    const rec = recommend(log)
    const current = log.cards[rec]
    const first = t.done === 0 && !t.retry
    const label = first ? '第一单' : lesson(current).label + ' · ' + (1 + (log.count % 3)) + '/3'
    const row = (id: number) => {
      const c = log.cards[id]
      const rest = lesson(c).waiting
      return `<button class="hr-card" data-order="${id}"><b>${topics[id]}</b><span class="${c.retry ? 'retry' : c.seal ? 'solo' : ''}">${status(c)}${rest && !c.retry && !c.seal ? ' · 隔 ' + rest + ' 项' : ''}</span>${icon(ChevronRight, 15)}</button>`
    }
    const outstanding = log.cards.flatMap((c, i) => (c.retry ? [row(i)] : []))
    const group = sections
      .map((title, i) => {
        const cards = log.cards.slice(starts[i], starts[i + 1]),
          done = cards.filter((c) => c.seal && !c.retry).length
        const n = cards.filter((c) => c.retry).length
        return `<details class="hr-group" style="--accent:${paint[i]}" ${expand === i ? 'open' : ''}>
      <summary>${signal(flags[i])}<b>${title}</b>${n ? '<em>复练 ' + n + '</em>' : ''}<span>${done}/${cards.length}</span>${icon(ChevronDown, 16)}</summary>
      ${cards.map((_, k) => row(starts[i] + k)).join('')}</details>`
      })
      .join('')
    sheet(
      '海河造城计划',
      `
      <section class="hr-board">
      <div class="hr-banner">
      <div class="hr-shore" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <small>${first ? '北岸开工 · 第一栋免费建' : t.mastered === 34 ? '七面金旗到齐！' : '海河工程队 · ' + note(t.unlocked)}</small>
      <strong>${t.mastered === 34 ? '总工程师，欢迎回港' : first ? '把码头和早点铺连起来' : '已掌握 ' + t.mastered + ' / 34 项'}</strong>
      <div class="hr-flags">${flags.map((f, i) => `<div>${signal(f)}${flagNames[i]}</div>`).join('')}</div>
      </div>
      <div class="hr-job">
      <div><span>${label} · ${sections[sectionOf(rec)]}</span><b>${orderJob(rec, lesson(current).stage, lesson(current).seed).title}</b></div>
      ${btn(String(rec), '接单', ArrowRight, 'is-primary')}</div>
      <button data-order="plan" class="hr-build">${icon(Hammer, 20)}<b>海边工地</b><span>${districts.length ? '已建 ' + districts.length + ' 栋 · ' : ''}还能建 ${t.capacity - districts.length} 栋</span>${icon(ChevronRight, 17)}</button>
      <div class="hr-head"><b>我的自查清单</b><span>完成 ${t.done} / 34　掌握 ${t.mastered} / 34</span></div>
      ${outstanding.length ? `<details class="hr-group hr-errors"><summary>${icon(TriangleAlert)}<b>回头再试</b><span>${outstanding.length} 项</span>${icon(ChevronDown, 16)}</summary>${outstanding.join('')}</details>` : ''}
      ${group}
      <details class="hr-rules"><summary>${icon(BookOpen, 16)}怎样拿金旗？${icon(ChevronDown, 16)}</summary>
      <p>每轮交 3 单，回工地试试新布局。也可以随时去建造或休息。</p><p>每项首过和首次验收各加 1 个建筑名额。先独立完成一次，再做好另外两项不同的工程，回来独立解决变式就能通过验收。</p>
      <p>提示、展开做法或答错后，修正也能拿首过名额。下一次换数据独立完成，才能继续验收。已解锁的建筑和旗子一直保留。</p>
      <p>一组全部完成升蓝旗，全部通过验收升金旗。过一阵子小猫还会带你回来温习。</p></details>
      </section>`,
      'map',
      'hr-menu',
    )
    if (expand >= 0) pick('.hr-group[open]').scrollIntoView({ block: 'nearest' })
    onPress = (a) => {
      if (a === 'plan') plan()
      else if (/^\d+$/.test(a)) play(Number(a))
    }
  }
  function play(id: number, district?: District) {
    fromPlanner = !!district
    active = id
    const { log, districts } = harbor(),
      c = log.cards[id],
      spec = lesson(c)
    const job = district ? supplyJob(district, spec.stage, spec.seed) : orderJob(id, spec.stage, spec.seed),
      card = orderMethod(id, job)
    let help = 0,
      failures = 0,
      last = '',
      done = false
    const info =
      c.failed || c.assisted
        ? '这次先修好，下次换一单自己试。'
        : spec.waiting && !c.seal
          ? '还要完成另外 ' + spec.waiting + ' 项才能验收。现在可以自由练习。'
          : spec.stage && !c.seal
            ? '这次自己完成，就能通过验收。'
            : ''
    sheet(
      job.title,
      `
      <div class="task-route">${icon(Flag, 16)}<span>${topics[id]} · ${spec.label}</span>${methodButton('method', '解题思路', 'data-order')}</div>
      ${info ? '<div class="hr-remind">' + info + '</div>' : ''}
      <p class="is-prompt">${job.prompt}</p>
      <div id="task-body"></div>
      <div id="task-message" role="status" hidden></div>
      <div class="is-row task-foot">
        ${btn('hint', '提示', Lightbulb, 'is-button gold')}
        <button class="mini-icon" data-order="reset" aria-label="重置操作">${icon(RotateCcw)}</button>
        ${btn('check', '提交工程', Check, 'is-primary')}
      </div>`,
      'returnOrder',
      'is-task hr-order',
    )
    const check = job.mount(pick('#task-body'))
    const feedback = (msg: string, oops = false) => {
      const target = pick('#task-message')
      target.hidden = false
      target.className = oops ? 'oops' : 'tip'
      target.innerText = msg
      if (failures >= 2)
        target.insertAdjacentHTML(
          'beforeend',
          '<div class="think-next">' + methodButton('method', '照着例子试一遍', 'data-order') + '</div>',
        )
      panel.scrollTop = panel.scrollHeight
    }
    const helpMe = () => {
      markHelp(c, 'assisted')
      save()
    }
    function method() {
      showMethod(card, job.title, {
        onReveal: !done && !c.assisted && !c.failed ? helpMe : undefined,
        summary: done ? job.why : undefined,
        returnLabel: done ? '返回工单' : '回去试试',
      })
    }
    function checkWork() {
      if (done) return
      const result = check()
      if (result !== true) {
        const body = pick('#task-body')
        const signature =
          body.innerHTML +
          Array.from(body.querySelectorAll('input,select'), (el) => (el as HTMLInputElement).value).join('|')
        if (!failures || last !== signature) {
          last = signature
          failures++
          markHelp(c, 'failed')
          save()
        }
        feedback(result + (failures >= 2 ? '\n小海鸥提醒你，' + job.hints[0] : ''), true)
        notify(false)
        return
      }
      done = true
      if (district) district.lit = true
      const flags = pennants(log)
      const { first, clean, seal, earned, waiting } = finish(log, id)
      const t = totals(log),
        section = sectionOf(id),
        flag = pennants(log)[section]
      save()
      notify(true)
      const title = seal ? '独立验收通过！' : clean ? '工程交付！' : '修好啦！'
      const hint = !clean
        ? '这次修好了。稍后换一单自己试，才算独立完成。'
        : seal
          ? note(t.unlocked)
          : c.seal && !c.retry
            ? '温习完成，试试别的工程。'
            : waiting
              ? '这是加练。再完成另外 ' + waiting + ' 项不同的工程就能验收。'
              : '完成另外两项不同的工程，再回来换题验收。'
      const next = recommend(log)
      const pause = log.count % 3 === 0
      const route = services(districts).steps.findIndex((n) => n < 3)
      const invitation =
        ['把码头、粮仓和早点铺连起来。', '让客栈挨着花园，再试着点亮灯塔。', '试试让同一座灯塔照到码头和烟花台。'][
          route
        ] ?? '基础航线已开通，试试工地里的规划挑战。'
      sheet(
        title,
        `<div class="hr-earned">${icon(seal ? BadgeCheck : Star, 32)}<div><b>${topics[id]}</b><small>${earned ? '建筑名额 +1 · ' : ''}${first ? '首建成功' : seal ? '拿到验收章' : c.retry ? '待复练' : '工单完成'}</small></div></div>
      ${flag > flags[section] ? `<p class="new-pet">${flagNames[section]}${flag === 1 ? '蓝' : '金'}旗在工地升起了！</p>` : ''}
      ${district ? '<p class="new-pet">屋顶的灯亮了！回到工地，点「看实景」找找看。</p>' : ''}<p class="hr-why">${job.why}</p>
      ${reflect(card, 'method', 'data-order')}
      <p class="is-fine">${hint}</p>
      ${pause ? '<div class="hr-pause"><b>这轮 3 单完成！</b> 休息一下，换你来当规划师。' + invitation + '</div>' : ''}
      <div class="is-row">${btn('next', pause ? '下一轮' : '下一单', Ship)}${tools}</div>
      <button class="replay-link" data-order="board">查看自查清单 · 已掌握 ${t.mastered} / 34</button>`,
        'returnOrder',
        'hr-result',
      )
      onPress = (a) => {
        if (a === 'method') method()
        if (a === 'next') play(next)
        if (a === 'plan') plan()
        if (a === 'board') board()
      }
    }
    onPress = (a) => {
      if (a === 'method') method()
      if (a === 'reset') play(id, district)
      if (a === 'hint') {
        helpMe()
        feedback(job.hints[Math.min(1, help++)])
      }
      if (a === 'check') checkWork()
    }
  }
  return {
    board,
    supply: (d: District) => play(supplyTopic(d), d),
    back: () => (fromPlanner ? plan() : board(sectionOf(active))),
  }
}
