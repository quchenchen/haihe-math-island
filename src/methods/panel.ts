import {
  createElement,
  type IconNode,
  X,
  BookOpen,
  ChevronDown,
  ArrowRight,
  MessageCircleQuestion,
  Compass,
} from 'lucide'
import type { Method } from './types'
import './panel.css'

const icon = (node: IconNode, s = 19) =>
  createElement(node, { width: s, height: s, 'stroke-width': 2.4, 'aria-hidden': 'true' }).outerHTML

// Use a separate native dialog so closing the guide never re-mounts the puzzle.
// This keeps drawings, partial answers, oven rounds, scrolling and focus intact.
const dialog = document.createElement('dialog')
dialog.id = 'thinking'
dialog.setAttribute('aria-labelledby', 'thinking-name')
document.body.append(dialog)
export const methodOpen = () => dialog.open
export function dismissMethod() {
  if (dialog.open) dialog.close()
}
dialog.addEventListener('click', (e) => {
  e.stopPropagation()
  if (e.target === dialog || (e.target as Element).closest('[data-think="return"]')) dismissMethod()
})
dialog.addEventListener('close', () => {
  if (!dialog.open) dialog.replaceChildren()
})

export function methodButton(action: string, label = '解题思路', attr = 'data-do') {
  return `<button type="button" class="method-link" ${attr}="${action}" aria-haspopup="dialog">${icon(BookOpen, 17)}<span>${label}</span></button>`
}
export function reflect(card: Method, action: string, attr = 'data-do') {
  return `<section class="method-reflect"><div>${icon(MessageCircleQuestion)}<b>讲给小海鸥听</b>${methodButton(action, '回看思路', attr)}</div><p>${card.reflect}</p></section>`
}
type Options = {
  // Only supplied for an unassisted attempt. Thinking about the first question
  // is free. Revealing the strategy is recorded exactly like asking for a hint.
  onReveal?: () => void
  returnLabel?: string
  summary?: string
  activity?: boolean
}
export function showMethod(card: Method, source: string, opts: Options = {}) {
  const { onReveal, returnLabel = '回去试试', summary, activity } = opts
  const step = (n: number, name: string, body: string) =>
    `<div class="think-step"><i>${n}</i><div><h3>${name}</h3><p>${body}</p></div></div>`
  dialog.innerHTML = `<div class="think-frame">
    <header class="think-head"><div>${icon(Compass, 19)}${activity ? '行动思路' : '解题思路'}<span>·</span><b></b></div>
    <button type="button" data-think="return" aria-label="关闭思路" autofocus>${icon(X, 21)}</button></header>
    <section class="think-content">
    <div class="think-name"><img src="./gull.svg" alt=""><h2 id="thinking-name">${card.name}</h2></div>
    ${step(1, '先观察', card.observe)}
    ${
      onReveal
        ? `<div class="think-choose"><button type="button" data-think="reveal">${icon(BookOpen)}看做法和检查${icon(ChevronDown, 17)}</button>
    <p>展开后这次算跟练，奖励照拿。<br>只看第一步，仍可独立完成。</p></div>`
        : ''
    }
    <div class="think-rest" ${onReveal ? 'hidden' : ''}>
    ${step(2, '怎么做', card.solve)}
    ${step(3, '查一查', card.check)}
    <details class="think-example"><summary>${icon(BookOpen, 18)}换个例子看一看${icon(ChevronDown, 18)}</summary><p>${card.example}</p></details>
    ${summary ? `<section class="think-summary"><h3>刚才这道题</h3><p></p></section>` : ''}
    </div></section>
    <footer><button type="button" data-think="return">${returnLabel}${icon(ArrowRight, 18)}</button></footer>
    </div>`
  dialog.querySelector('.think-head b')!.textContent = source
  if (summary) dialog.querySelector('.think-summary p')!.textContent = summary
  const rest = dialog.querySelector<HTMLElement>('.think-rest')!
  if (onReveal) {
    const reveal = dialog.querySelector<HTMLButtonElement>('[data-think="reveal"]')!
    reveal.onclick = () => {
      onReveal()
      dialog.querySelector('.think-choose')!.remove()
      rest.hidden = false
      rest.tabIndex = -1
      rest.focus({ preventScroll: true })
      const top = rest.getBoundingClientRect().top
      const end = dialog.querySelector('footer')!.getBoundingClientRect().top
      if (top + 96 > end) rest.scrollIntoView({ block: 'start' })
    }
  }
  const example = dialog.querySelector('details')!
  example.ontoggle = () => {
    if (example.open && dialog.open && example.isConnected) example.scrollIntoView({ block: 'nearest' })
  }
  dialog.showModal()
  dialog.querySelector('.think-content')!.scrollTop = 0
}
