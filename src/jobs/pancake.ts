import type { Job } from './types.ts'

const faceName = (face: number) => Math.floor(face / 2) + 1 + '号' + (face % 2 ? '反面' : '正面')
const shortName = (face: number) => Math.floor(face / 2) + 1 + (face % 2 ? '反' : '正')

// One face is one unit of work. The two faces of cake i are 2*i and 2*i+1.
// Every order has at least two cakes. Even orders can be done in pairs, odd
// orders by rotating the final three cakes. Both constructions fill every slot.
export function kitchen(seed: number) {
  const index = Number.isSafeInteger(seed) && seed > 0 ? seed - 1 : 0
  const count = 3 + (index % 4)
  const minutes = [3, 2, 4][index % 3]
  const rounds: number[][] = []
  let selected: number[] = []
  const cooked = () => rounds.flat()
  const ready = () => cooked().length === count * 2
  function choose(face: number) {
    if (!Number.isInteger(face) || face < 0 || face >= count * 2) return '请从下面的饼里选一面。'
    if (cooked().includes(face)) return '这一面已经熟啦，换个还没烙过的面。'
    if (selected.includes(face)) {
      selected = selected.filter((x) => x !== face)
      return ''
    }
    if (selected.some((x) => Math.floor(x / 2) === Math.floor(face / 2)))
      return '一张饼不能同时烙两面。换一张饼搭伴吧！'
    if (selected.length === 2) return '锅里放满了。再点一次选中的面就能取下。'
    selected.push(face)
    return ''
  }
  function bake() {
    if (!selected.length) return false
    rounds.push(selected)
    selected = []
    return true
  }
  function undo() {
    if (!rounds.length) return false
    rounds.pop()
    selected = []
    return true
  }
  function stranded() {
    const done = cooked()
    if (done.length !== count * 2 - 2) return false
    for (let i = 0; i < count * 2; i += 2) if (!done.includes(i) && !done.includes(i + 1)) return true
    return false
  }
  function check(): true | string {
    if (!ready()) {
      if (selected.length) return '锅里的饼还没烙，点“烙一轮”再交单。'
      const left = count * 2 - cooked().length
      if (left === 1) return '只差最后一面！选好后点“烙一轮”。'
      if (stranded()) return '最后这张还要烙两面。撤销上轮，让它早点上锅试试。'
      return '还有 ' + left + ' 面没烙。挑两张不同的饼搭伴上锅。'
    }
    if (rounds.length === count) return true
    const gap = rounds.findIndex((row) => row.length < 2)
    return '都熟啦！第 ' + (gap + 1) + ' 轮有个空位。撤销到那一轮，试着每轮放满两张。'
  }
  function view() {
    return {
      count,
      minutes,
      rounds: rounds.map((r) => [...r]),
      selected: [...selected],
      cooked: cooked(),
      elapsed: rounds.length * minutes,
      ready: ready(),
      stranded: stranded(),
    }
  }
  return { choose, bake, undo, check, view }
}

export function pancake(seed: number): Job {
  const { count, minutes } = kitchen(seed).view()
  return {
    title: '煎饼小掌柜',
    prompt:
      '来了 ' +
      count +
      ' 张饼的订单！每张要烙正反两面，一锅最多放两张，每轮 ' +
      minutes +
      ' 分钟。怎样用最短时间烙完？',
    hints: [
      '一共要烙 ' + count * 2 + ' 面，每轮最多烙 2 面。每轮都放满，最少要几轮？',
      count % 2
        ? '剩三张时，先烙两张的正面。下一轮只翻一张，另一张先换下来，让第三张上锅。'
        : '试着两张一组，先一起烙正面，再一起翻过来。能让每一轮都不空锅位吗？',
    ],
    why:
      count +
      ' 张饼有 ' +
      count * 2 +
      ' 面，每轮最多烙 2 面，至少要 ' +
      count +
      ' 轮。你每轮都放满了，' +
      count +
      ' × ' +
      minutes +
      ' = ' +
      count * minutes +
      ' 分钟就是最短时间！',
    mount(host) {
      const game = kitchen(seed)
      const root = document.createElement('div')
      root.className = 'pan-shop'
      root.innerHTML = `
        <div class="pan-stats"><span>已熟 <b></b> 面</span><span>用时 <b></b> 分钟</span></div>
        <div class="pan-stove">
          <div class="pan-iron">
            <div class="pan-spot"></div><div class="pan-spot"></div>
          </div>
          <span class="pan-sizzle" aria-hidden="true"></span>
        </div>
        <div class="pan-note" role="status"></div>
        <div class="pan-plates"></div>
        <div class="pan-tools">
          <button type="button" data-pan-undo>↶ 撤销上轮</button>
          <button type="button" data-bake>烙一轮 <small>＋${minutes} 分钟</small></button>
        </div>
        <div class="pan-ticket" aria-label="每轮记录"></div>`
      host.append(root)
      const plates = root.querySelector<HTMLElement>('.pan-plates')!
      const faces: HTMLButtonElement[] = []
      for (let i = 0; i < count; i++) {
        const plate = document.createElement('div')
        plate.className = 'pan-plate'
        plate.innerHTML = '<strong>' + (i + 1) + ' 号饼</strong>'
        for (let side = 0; side < 2; side++) {
          const id = i * 2 + side
          const button = document.createElement('button')
          button.type = 'button'
          button.dataset.face = String(id)
          button.textContent = side ? '反' : '正'
          button.onclick = () => paint(game.choose(id))
          plate.append(button)
          faces.push(button)
        }
        plates.append(plate)
      }
      const stats = root.querySelectorAll('.pan-stats b')
      const spots = root.querySelectorAll<HTMLElement>('.pan-spot')
      const note = root.querySelector<HTMLElement>('.pan-note')!
      const ticket = root.querySelector<HTMLElement>('.pan-ticket')!
      const bake = root.querySelector<HTMLButtonElement>('[data-bake]')!
      const undo = root.querySelector<HTMLButtonElement>('[data-pan-undo]')!
      function paint(message = '') {
        const state = game.view()
        const { selected, cooked, rounds, ready } = state
        stats[0].textContent = cooked.length + ' / ' + count * 2
        stats[1].textContent = String(state.elapsed)
        faces.forEach((b, id) => {
          const done = cooked.includes(id)
          b.disabled = done
          b.setAttribute('aria-pressed', String(selected.includes(id)))
          b.setAttribute('aria-label', faceName(id) + (done ? '，已熟' : ''))
          if (id % 2) b.parentElement!.classList.toggle('pan-done', done && cooked.includes(id - 1))
        })
        spots.forEach((el, i) => {
          const face = selected[i]
          el.classList.toggle('pan-full', face !== undefined)
          el.textContent = face !== undefined ? shortName(face) : ready ? '✓' : '空位'
        })
        bake.disabled = ready || !selected.length
        undo.disabled = !rounds.length
        ticket.hidden = !rounds.length
        ticket.innerHTML = rounds
          .map(
            (row, i) =>
              '<span' +
              (row.length < 2 ? ' class="pan-gap"' : '') +
              '><small>第' +
              (i + 1) +
              '轮</small>' +
              shortName(row[0]) +
              ' · ' +
              (row.length > 1 ? shortName(row[1]) : '空') +
              '</span>',
          )
          .join('')
        const solved = game.check()
        if (!message) {
          if (ready) message = solved === true ? '两面金黄，正好出锅！可以交给伙伴啦。' : solved
          else if (selected.length === 2) message = '两个锅位都满啦！点“烙一轮”开火。'
          else if (state.stranded) message = '只剩同一张饼的两面了。试着撤销上一轮，让它早点上锅。'
          else if (selected.length === 1)
            message =
              cooked.length === count * 2 - 1
                ? '只剩最后一面，烙好就能出锅。'
                : '还可以加一张。再点选中的面就能取下。'
          else if (rounds.length) message = '选另一面翻着烙，也可以让新饼上锅。'
          else message = '点“正”或“反”选面上锅，想多久都行。'
        }
        note.textContent = message
      }
      bake.onclick = () => {
        if (!game.bake()) return
        paint()
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const sparks = root.querySelector<HTMLElement>('.pan-sizzle')!
          sparks.animate?.(
            [
              { opacity: 0, transform: 'translateY(0)' },
              { opacity: 1, offset: 0.3 },
              { opacity: 0, transform: 'translateY(-24px)' },
            ],
            { duration: 420 },
          )
        }
      }
      undo.onclick = () => {
        if (game.undo()) paint('上轮撤销了，烙饼的时间也退回来啦。')
      }
      paint()
      return game.check
    },
  }
}
