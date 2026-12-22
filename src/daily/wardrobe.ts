import type { DailyLog } from './route.ts'
import { buddyNames, featherCount, requirement, rewardGoal, unlocked } from './rewards.ts'

// The little portraits are local vectors so the whole collection also works offline.
const star = (x: number, y: number, size = 1) =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0-12 4-4 13-3 7 3 8 12 0 8 -8 12 -7 3 -13-3 -4-4Z" fill="#ffda60" stroke="#a3612b"/>`
const face = (x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})" stroke="none">
  <g fill="#ff9a8b"><ellipse cx="-21" cy="5" rx="6" ry="3.5"/><ellipse cx="21" cy="5" rx="6" ry="3.5"/></g>
  <g fill="#19384f"><ellipse cx="-14" rx="3.6" ry="5.5"/><ellipse cx="14" rx="3.6" ry="5.5"/></g>
  <g fill="white"><circle cx="-13" cy="-2" r="1.3"/><circle cx="15" cy="-2" r="1.3"/></g>
  <path d="M-5 3q5 7 10 0" fill="none" stroke="#19384f" stroke-width="2.7"/>
  </g>`

const plane = `<path d="M8 68q15-19 23-10t-11 27l17-4" fill="none" stroke="#5298b9" stroke-dasharray="3 6"/>
  <path fill="#fafdfd" d="M13 40 139 13 93 86 57 59Z"/>
  <path fill="#a0d7f4" d="M57 59 139 13 52 49 46 80Z"/>
  <path fill="#4ea1ce" d="M46 80 57 59 71 70Z"/>
  <path fill="#f27450" stroke-width="1.6" d="M103 21 122 17 93 32 77 38Z"/>
  <path d="m105 68-14-7 11-14 12 6Z" stroke="none" fill="#ef7049"/>
  <path stroke="#7cb1ce" d="m20 29 14-4m7-1 8-2m54 63 11-12"/>
  <g transform="rotate(-10 83 55)">${face(83, 55, 0.61)}</g>${star(32, 18, 0.62)}`

const jelly = `<g stroke-width="9" fill="none" stroke="#7851a6">
    <path d="M49 58c0 16-19 22-5 27M66 62c-14 17 13 19-1 29M86 61c-9 17 15 18 4 26M100 56c12 8 0 23 12 22"/></g>
    <g stroke-width="5" fill="none" stroke="#e4a5e3"><path d="M49 58c0 16-19 22-5 27M66 62c-14 17 13 19-1 29M86 61c-9 17 15 18 4 26M100 56c12 8 0 23 12 22"/></g>
    <path d="M34 55C34-4 118-4 118 55Q113 69 101 61Q91 73 77 63Q64 73 52 61Q39 69 34 55Z" fill="#dcb5ff" stroke="#74458d"/>
    <path d="M37 49q42 15 78 0v7q-3 8-13 2-13 11-25 1-15 10-24-1-16 7-16-4" fill="#c286ea" stroke="none"/>
    <path d="M46 36q8-14 22-15" stroke="#fff6f9" stroke-width="6" fill="none"/>
    ${face(76, 41, 0.98)}${star(99, 21, 0.92)}${star(23, 59, 0.6)}
    <g stroke="#a076bd" stroke-width="1.5" fill="#fff7ff"><circle cx="28" cy="34" r="4"/><circle cx="129" cy="57" r="4"/><circle cx="120" cy="15" r="2"/></g>`

const rocket = `<g transform="rotate(28 75 52)">
  <path d="M63 73q-1 15 12 26 13-13 12-26" fill="#ff9b32" stroke="#c95532"/>
  <path d="M70 76q-2 8 5 17 7-7 5-17" fill="#ffe680" stroke="none"/>
  <path d="M57 48Q35 55 41 83L62 69H90L110 83Q114 57 93 48Z" fill="#e2504f"/>
  <path d="M59 65H91V78H59Z" fill="#549bc5"/>
  <path d="M55 69C46 44 56 16 75 5Q106 25 95 69Z" fill="#fcfdfa"/>
  <path d="M58 24Q65 10 75 5Q87 12 92 24Z" fill="#ff795b"/>
  <circle cx="75" cy="44" r="15" fill="#78dbed"/><path d="M66 38q3-5 8-5" stroke="white" stroke-width="3"/>
  ${face(75, 44, 0.47)}
  <path d="M53 62H96" stroke="#e5604c" stroke-width="5"/></g>
  ${star(34, 36, 0.8)}${star(113, 68, 0.55)}
  <path d="M23 82 37 61M27 57l6-9M49 19l4-6M111 45l13-20" stroke="#82a3d4"/>`

const whale = `<path d="M106 58Q112 34 139 37Q137 47 126 54Q137 53 143 66Q127 74 109 65Z" fill="#70badd"/>
  <path d="M18 64C5 43 23 18 52 18Q76 4 89 24Q107 24 110 46L125 58C115 92 45 101 18 64Z" fill="#62c5f3"/>
  <path d="M17 52Q26 72 60 66Q87 60 103 71Q110 75 119 67C95 101 16 88 17 52Z" fill="#fff9db" stroke-width="1.5"/>
  <path d="M73 61Q80 81 99 77Q100 65 88 60" fill="#4cabe7"/>
  <path d="M24 32Q15 15 39 18Q48 2 63 14Q74 4 85 17Q103 14 104 31Q93 38 81 31Q66 40 52 30Q37 41 24 32Z" fill="#f6fffe" stroke="#4789b8"/>
  <path d="M50 75q1 4 4 8m7-10q0 5 5 11m6-9 4 8" stroke="#d9b994" stroke-width="1.7"/>
  ${face(46, 48, 0.9)}${star(114, 20, 0.69)}
  <path d="M28 90q5 4 10 0m0 0q5 4 10 0m55-1q5 4 10 0m0 0q5 4 10 0" fill="none" stroke="#5297bf"/>`

const dragon = `<g fill="none" stroke-width="5">
  <path stroke="#ef726f" d="M16 57Q18 8 79 15"/>
  <path stroke="#edb93b" d="M21 58Q23 14 78 20"/>
  <path stroke="#4baec1" d="M26 60Q29 20 77 25"/></g>
  <path d="M93 47Q136 49 127 23Q154 52 105 66Z" fill="#b3a0eb"/>
  <path d="M46 53Q8 47 16 80Q19 90 38 72Q55 98 93 80Q108 72 101 51Z" fill="#58cca0"/>
  <path d="M36 69Q21 62 16 77Q11 61 32 58L45 60" fill="#7cddad"/>
  <path d="M69 63Q90 66 95 59Q100 88 63 83" fill="#ffe794"/>
  <path d="M66 47Q38 6 24 35L38 41 28 47 43 52 39 61Q53 62 66 47Z" fill="#a391f0"/>
  <path d="m39 40 19 6-14 6" stroke="#f6d7ba" stroke-width="3" fill="none"/>
  <path d="M75 29Q60 13 70 6L88 21M106 20l16-14q5 16-9 24" fill="#f9cc53"/>
  <path d="M62 46Q59 18 92 18Q129 14 128 43Q135 66 98 65Q64 72 62 46Z" fill="#91e4af"/>
  <path d="M65 29 53 26Q48 41 64 42M124 29l14-4q3 14-11 17" fill="#69c99b"/>
  <path d="M52 77Q44 90 60 89L67 84M83 81Q81 95 97 88L99 81" fill="#83d8a8"/>
  ${face(96, 43, 1.02)}${star(94, 23, 0.56)}${star(23, 77, 0.54)}`

const corn = `<path d="M50 85q-10 1-9 8h20l5-10m22 1q3 8 4 9h19q0-7-12-9" fill="#723a42"/>
  <path d="M38 62Q19 58 25 45Q30 38 36 46L50 59M110 58Q126 37 132 46Q136 61 116 66" fill="#ffdc7d"/>
  <path d="M39 45C21 27 47 17 50 26Q44 10 64 13Q76-2 88 16Q108 10 107 26Q128 22 114 47Z" fill="#ffe398"/>
  <path d="M43 41Q34 24 54 30Q62 15 77 30Q91 18 98 31Q113 28 114 42" fill="#fff3ce"/>
  <path d="M37 42H116L105 86H49Z" fill="#e85f57"/>
  <path d="M48 43 57 85H67L63 43M89 43 85 85H96L104 43" stroke="none" fill="#fff4ca"/>
  <rect x="34" y="38" width="85" height="10" rx="5" fill="#f88164"/>
  <ellipse cx="76" cy="64" rx="27" ry="17" fill="#ffedaf" stroke="#b45930"/>
  ${face(76, 63, 0.79)}${star(20, 27, 0.6)}${star(129, 14, 0.7)}`

const drawings = ['', plane, jelly, rocket, whale, dragon, corn]
const palettes = ['', '#bef0fa', '#e6d4ff', '#d4defe', '#b2eafa', '#baefda', '#ffe3af']
const feather = `<svg aria-hidden="true" width="27" height="28" viewBox="0 0 32 32" fill="none" stroke-linejoin="round" stroke-linecap="round">
  <path d="M7 25Q1 13 15 7L28 3Q30 14 24 17L18 18 21 20Q18 25 7 25Z" fill="#ffda6b" stroke="#753e18" stroke-width="2"/>
  <path d="M3 29 22 10" stroke="#a75e1d" stroke-width="2"/></svg>`

function portrait(i: number) {
  return `<svg viewBox="0 0 152 104" class="dw-portrait" aria-hidden="true" stroke="#1d4661" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="76" cy="94" rx="39" ry="4" fill="#1b587d" opacity=".14" stroke="none"/>
    <g class="dw-float" style="animation-delay:-${i * 0.42}s">${drawings[i]}</g>
  </svg>`
}

export function mountWardrobe(host: HTMLElement, d: DailyLog, onEquip: (id: number) => void) {
  const ids = buddyNames.map((_, i) => i).slice(1)
  const available = ids.filter((i) => unlocked(d, i)).length
  const total = featherCount(d)
  host.innerHTML = `<div class="dw-wrap">
    <div class="dw-summary"><div><b>${feather}星羽 ${total} 根</b><span>伙伴 ${available} / 6</span></div>
      <p>${rewardGoal(d)}</p></div>
    <div class="dw-grid">${ids
      .map((i) => {
        const active = d.buddy === i,
          owned = unlocked(d, i),
          name = buddyNames[i]
        const action = active ? '收起' : owned ? '带上它' : '未解锁'
        return `<section data-companion="${i}" class="dw-card ${active ? 'dw-active' : ''} ${owned ? 'dw-owned' : ''}" style="--dw-sky:${palettes[i]}">
        <div class="dw-view">${portrait(i)}${active ? '<span>同行中</span>' : ''}</div>
        <h3>${name}</h3>
        <div class="dw-need">${requirement(d, i)}</div>
        <button type="button" data-buddy="${i}" aria-pressed="${active}" aria-label="${name}，${action}" ${owned ? '' : 'disabled'}>${action}</button>
      </section>`
      })
      .join('')}</div>
    <details class="dw-rules" ${total === 0 ? 'open' : ''}><summary>怎样邀请伙伴？</summary>
      <p>先过原题，再点「试变式」。同一关的两种变式各独立答对一次，就收下 <b>1 根星羽</b>。看过提示可以再试，已收集的星羽不会被扣掉。</p>
      <p>第一次过必做原题，得 1 个木头或石料。送完一座岛的必做信件，收邮票、得 3 份星砂，还能放飞热气球。</p>
      <p>集齐必做关的星羽就有彩虹飞龙。第 8 岛的选做原题单独送爆米花精灵和 2 份星砂。</p>
    </details></div>`
  host.querySelectorAll<HTMLButtonElement>('button[data-buddy]').forEach((button) => {
    const id = Number(button.dataset.buddy)
    button.onclick = () => {
      if (unlocked(d, id)) onEquip(d.buddy === id ? 0 : id)
    }
  })
}
