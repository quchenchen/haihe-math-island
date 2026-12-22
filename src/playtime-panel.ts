import { createElement, Clock3, ChevronRight, ShieldCheck, X, type IconNode } from 'lucide'
import { familyClock, policyKey, type ParentInput } from './family'
import { clockText } from './playtime'
import './playtime.css'

const icon = (node: IconNode, size = 21) =>
  createElement(node, { width: size, height: size, 'stroke-width': 2.4, 'aria-hidden': 'true' }).outerHTML

export const timeEntry = `<button class="time-entry" data-act="playtime">
  ${icon(Clock3, 24)}<span>防沉迷 · 家长设置<small id="time-left"></small><small id="time-status" role="status"></small></span>${icon(ChevronRight)}</button>`

const password = (name: string, label: string) =>
  `<label>${label}<input type="password" inputmode="numeric" maxlength="8" name="${name}"
    autocomplete="off" placeholder="4～8 位数字"></label>`

const amount = (name: string, label: string, value: number, max: number) =>
  `<label>${label}<span><input type="number" inputmode="numeric" name="${name}" min="1" max="${max}" value="${value}"> 分钟</span></label>`

type View = 'play' | 'manage' | 'daily' | 'rest' | 'ready'

export function playtimePanel(onPause: () => void) {
  const clock = familyClock()
  const dialog = document.createElement('dialog')
  dialog.id = 'playtime'
  dialog.setAttribute('aria-labelledby', 'time-title')
  const notice = document.createElement('div')
  notice.id = 'time-notice'
  notice.setAttribute('role', 'status')
  notice.setAttribute('popover', 'manual')
  notice.hidden = true
  document.body.append(dialog, notice)
  let view: View = 'play'
  let waiting = false
  let busy = false
  let timer = 0
  let away = false
  let left = clock.sample(false)
  const background = () => document.hidden || away

  function updateEntry() {
    const target = document.getElementById('time-left')
    if (target) target.textContent = '今天还剩 ' + clockText(left.daily) + ' · 本次还剩 ' + clockText(left.playable)
    const status = document.getElementById('time-status')
    if (status && !clock.persistent) status.textContent = '无法存储，计时仅在本页有效'
    else if (status && !clock.policy.pin) status.textContent = '请家长先设置密码'
  }

  function warning() {
    const seconds = Math.ceil(left.playable / 1000)
    const show =
      !dialog.open &&
      !background() &&
      ((seconds <= 120 && seconds > 114) || (seconds <= 60 && seconds > 54) || seconds <= 10)
    if (!show) {
      if (!notice.hidden) {
        notice.hidePopover?.()
        notice.hidden = true
      }
      return
    }
    const daily = left.daily <= left.session
    notice.textContent =
      (daily ? '今天' : '本次') +
      '还剩 ' +
      clockText(left.playable) +
      (daily ? '，明天再来探险吧' : '，准备休息一下吧')
    notice.hidden = false
    if (notice.showPopover && !notice.matches(':popover-open')) notice.showPopover()
  }

  function show(body: string) {
    dialog.classList.toggle('time-editing', view === 'manage')
    dialog.innerHTML = body
    if (!dialog.open) {
      for (const [id, target] of captured) if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
      onPause()
      dialog.showModal()
    }
    dialog.scrollTop = 0
    dialog.querySelector<HTMLElement>('#time-title')!.focus({ preventScroll: true })
  }

  function lockScreen() {
    const next = left.lock ?? 'ready'
    if (view !== next) {
      view = next
      waiting = true
      const daily = view === 'daily',
        ready = view === 'ready'
      const title = daily ? '今天的探险结束啦' : ready ? '休息好啦！' : '到岸啦，休息一下'
      const desc = daily
        ? '今天的 ' + clock.policy.daily + ' 分钟已用完。明天零点后，又可以登岛啦。'
        : ready
          ? '今天还剩 ' + clockText(left.daily) + '，准备好了再出发。'
          : '伸个懒腰，看看远处的风景吧。'
      show(`<section class="time-break">
        <div class="time-sky"><img src="./gull.svg" alt=""></div>
        <h2 id="time-title" tabindex="-1">${title}</h2><p>${desc}</p>
        ${view === 'rest' ? '<div class="time-count"><b role="timer"></b><span>后可以继续</span></div>' : ''}
        ${ready ? '<button class="primary" data-time="resume">继续探险</button>' : ''}
        <button class="time-parent" data-time="manage">${icon(ShieldCheck, 18)}家长设置</button>
      </section>`)
    }
    if (view === 'rest') dialog.querySelector('[role=timer]')!.textContent = clockText(left.rest)
  }

  function tick() {
    clearTimeout(timer)
    left = clock.sample(!background() && !dialog.open)
    if (view !== 'manage' && (left.lock || waiting)) lockScreen()
    updateEntry()
    warning()
    if (!background()) {
      const toLimit = dialog.open ? left.rest : left.playable
      timer = window.setTimeout(tick, Math.min(1000, toLimit || 1000))
    }
  }

  function manage() {
    tick()
    if (view === 'manage') return
    clock.sample(false)
    view = 'manage'
    const { daily, session, rest, pin } = clock.policy
    const newPin = password('newPin', pin ? '新密码' : '设置密码') + password('confirmPin', '确认密码')
    show(`<form class="time-form" autocomplete="off" novalidate>
      <div class="sheetTitle"><h2 id="time-title" tabindex="-1">${icon(ShieldCheck, 24)}防沉迷设置</h2>
        <button type="button" data-time="back" aria-label="返回" class="close">${icon(X)}</button></div>
      <div class="time-limits"><div class="time-balance">
        <span>今天还剩<b>${clockText(left.daily)}</b></span>
        <span>本次还剩<b>${clockText(left.playable)}</b></span>
      </div>
      <fieldset>
        ${amount('daily', '每天总时长', daily, 1440)}
        ${amount('session', '每次最长', session, 1440)}
        ${amount('rest', '休息时长', rest, 120)}
      </fieldset>
      <p class="time-help">每天零点恢复总时长。切到后台会暂停计时，休息够了再回来才算新的一次。</p></div>
      <div class="time-protection"><fieldset>
        ${
          pin
            ? password('pin', '家长密码') + '<details><summary>修改家长密码</summary>' + newPin + '</details>'
            : '<p>请家长设置密码，以后修改时限需要验证。</p>' + newPin
        }
      </fieldset>
      <p class="time-help">${clock.persistent ? '仅保存在本机当前浏览器，请记好密码。' : '本地存储不可用，无法保存设置。计时仅在本页有效。'}</p>
      <p role="alert"></p>
      <button type="submit" class="primary">${pin ? '验证并保存' : '设置密码并保存'}</button></div>
    </form>`)
    warning()
  }

  function back() {
    if (busy) return
    view = 'play'
    if (!waiting && !left.lock) {
      dialog.close()
      dialog.replaceChildren()
    }
    tick()
  }

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    if (view === 'manage') back()
  })
  dialog.addEventListener('click', (event) => {
    event.stopPropagation()
    const action = (event.target as Element).closest<HTMLElement>('[data-time]')?.dataset.time
    if (action === 'manage') manage()
    if (action === 'back') back()
    if (action === 'resume' && view === 'ready') {
      waiting = false
      back()
    }
  })
  dialog.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (busy || view !== 'manage') return
    const form = event.target as HTMLFormElement
    const fields = new FormData(form)
    const value = (name: string) => String(fields.get(name) ?? '')
    const input: ParentInput = {
      daily: Number(value('daily')),
      session: Number(value('session')),
      rest: Number(value('rest')),
      pin: value('pin'),
      newPin: value('newPin'),
      confirmPin: value('confirmPin'),
    }
    const alert = form.querySelector<HTMLElement>('[role=alert]')!
    const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!
    const label = submit.textContent
    alert.textContent = ''
    busy = true
    submit.textContent = '正在验证…'
    form.querySelectorAll('button,fieldset').forEach((node) => node.setAttribute('disabled', ''))
    let error = ''
    try {
      error = await clock.configure(input)
    } catch {
      error = '密码没有保存成功，请稍后再试。'
    } finally {
      busy = false
      submit.textContent = label
      form.querySelectorAll('button,fieldset').forEach((node) => node.removeAttribute('disabled'))
    }
    if (error) {
      alert.textContent = error
      alert.scrollIntoView({ block: 'nearest' })
    } else {
      const status = document.getElementById('time-status')
      if (status) status.textContent = '家长设置已保存'
      tick()
      back()
    }
  })

  // A puzzle or joystick can still own a captured pointer when time runs out.
  const captured = new Map<number, Element>()
  window.addEventListener('gotpointercapture', (e) => captured.set(e.pointerId, e.target as Element))
  window.addEventListener('lostpointercapture', (e) => captured.delete(e.pointerId))
  window.addEventListener('storage', (event) => {
    if (event.key === policyKey) {
      clock.loadPolicy()
      tick()
    }
  })
  document.addEventListener('visibilitychange', tick)
  window.addEventListener('pagehide', () => {
    away = true
    tick()
  })
  window.addEventListener('pageshow', () => {
    away = false
    clock.loadPolicy()
    tick()
  })
  tick()
  return { dialog, manage, updateEntry }
}
