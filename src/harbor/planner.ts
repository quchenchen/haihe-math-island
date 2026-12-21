import {
  createElement,
  type IconNode,
  Ship,
  Flower2,
  Sparkles,
  LockKeyhole,
  RotateCw,
  Undo2,
  MapPin,
  Hammer,
  Eye,
  Package,
  Grid2X2,
  Check,
  Move,
  Trash2,
  Replace,
  ArrowRight,
} from 'lucide'
import {
  plans,
  kinds,
  routes,
  bounds,
  layout,
  clampSite,
  fits,
  services,
  recommend,
  isOccupied,
  distance,
  construct,
  inZone,
  challenges,
  challengesFor,
  zones,
  type District,
  type Kind,
} from './planner-model.ts'

export { isOccupied, validDistricts, type District } from './planner-model.ts'

type Options = {
  grid: number[][]
  districts: District[]
  capacity: number
  mastered: number
  save: () => void
  study: () => void
  view: () => void
  manual: () => void
  supply?: (d: District) => void
}

const icon = (node: IconNode, n = 17) =>
  createElement(node, { width: n, height: n, 'stroke-width': 2.4, 'aria-hidden': 'true' }).outerHTML
const btn = (key: string, label: string, glyph?: IconNode, style = '', disabled = false) =>
  `<button type="button" data-plan="${key}" class="${style}" ${disabled ? 'disabled' : ''}>${glyph ? icon(glyph) : ''}${label}</button>`
const palette = [
  '#ffe8b2',
  '#ef6637',
  '#a46734',
  '#50aa31',
  '#ffca28',
  '#23b3ee',
  '#fc858b',
  '#22d6af',
  '#a387f5',
  '#fff4aa',
]
const thumbnails = new Map<string, string>()
// Isometric drawing of the exact same columns that will be sent to the 3D scene.
function thumbnail(kind: Kind, turn = 0) {
  const key = kind + turn
  if (thumbnails.has(key)) return thumbnails.get(key)!
  const rows = layout(kind, turn)
  let shapes = '',
    top = 0
  rows.forEach((line, y) =>
    line.forEach((s, x) => {
      for (let h = 0; h < s.length; h++) {
        const left = (x - y) * 10,
          up = (x + y) * 5 - (h + 1) * 11
        top = Math.min(top, up - 5)
        shapes += `<g transform="translate(${left} ${up})" fill="${palette[Number(s[h])]}" stroke="#53391f" stroke-opacity=".16" stroke-width=".6" stroke-linejoin="round">
        <path d="M-10 0l10-5 10 5v11l-10 5-10-5z"/>
        <path d="M-10 0L0 5l10-5L0-5Z" fill="#fff" fill-opacity=".24"/>
        <path d="M0 5l10-5v11l-10 5Z" fill="#261532" fill-opacity=".22"/>
      </g>`
      }
    }),
  )
  const span = rows.length + rows[0].length
  const svg = `<svg viewBox="${-rows.length * 10 - 1} ${top - 1} ${span * 10 + 2} ${span * 5 - top + 2}" aria-hidden="true">${shapes}</svg>`
  thumbnails.set(key, svg)
  return svg
}
const routeRules = [
  '码头挨粮仓，粮仓挨早点铺。只碰角不算。',
  '客栈紧挨花园，灯塔离客栈不超过 3 格。',
  '开通前两条航线，再让同一座灯塔照到码头和烟花台。',
]
const challengeRules = [
  '在最下面 4 排内开通早点船，区外的建筑不算。',
  '两座客栈紧挨同一座花园，还要让一座灯塔照到这两座客栈。',
  '只用右下角 6 × 5 格办烟花节，两条航线也要在框内开通。',
]
const summary = (book: ReturnType<typeof services>) =>
  `供餐 ${book.open.length} 处　住宿 ${book.lit.length} 处　烟花 ${book.rockets.length} 处`

function measureSite(d: District, others: District[]) {
  const service = services(others)
  const of = (k: Kind) => others.filter((x) => x.kind === k)
  const gap = (matches: District[]) => (matches.length ? Math.min(...matches.map((m) => distance(d, m))) : undefined)
  const near = (matches: District[], name: string, limit: number) => {
    const n = gap(matches)
    if (n === undefined) return ''
    return (
      `到${name} ${n} 格。` +
      (n > limit ? `再靠近 ${n - limit} 格就够了。` : limit === 1 ? '两栋建筑已经挨在一起了。' : '在灯光范围内。')
    )
  }
  switch (d.kind) {
    case 'store':
      return near(of('pier'), '码头', 1)
    case 'cafe':
      return near(service.stocked, '有货的粮仓', 1)
    case 'inn': {
      const flower = gap(of('garden')),
        tower = gap(of('beacon'))
      if (flower !== undefined && tower !== undefined)
        return `到花园 ${flower} 格（要 1 格），到灯塔 ${tower} 格（最多 3 格）。`
      return near(of('garden'), '花园', 1)
    }
    case 'beacon': {
      const found = others.filter((x) => ['pier', 'inn', 'firework'].includes(x.kind) && distance(d, x) <= 3)
      return `横竖合计最多 3 格。灯光能照到 ${found.length} 处设施（码头、客栈、烟花台）。`
    }
    case 'firework':
      return near(service.harborLights, '照到码头的灯塔', 3)
    default:
      return ''
  }
}

function mapHtml(
  grid: number[][],
  districts: District[],
  old: District | undefined,
  ghost: District | undefined,
  invalid: boolean,
  area: number,
) {
  const book = services(districts)
  const active = [...book.open, ...book.lit, ...book.rockets, ...book.stocked]
  const current = ghost ?? old
  const light = current?.kind === 'beacon' ? current : null
  const tile = (d: District, extra: string) => {
    const { x, y, w, h } = bounds(d)
    const text = plans[d.kind]
    return `<span aria-hidden="true" class="hp-lot ${extra} ${d.lit ? 'hp-lantern' : ''}" style="grid-area:${y + 1} / ${x + 1} / span ${h} / span ${w};--lot:${text.tint}">
      ${thumbnail(d.kind, d.turn)}${active.includes(d) ? '<i>✓</i>' : ''}</span>`
  }
  const cells = grid.map((col, i) => {
    const owner = districts.find((d) => isOccupied([d], i))
    const hand = col.length && !owner
    const lighted = light && distance(light, { kind: 'beacon', at: i, turn: 0 }) <= 3
    const name = owner ? plans[owner.kind].name + (owner.lit ? '，已挂灯' : '') : hand ? '手搭作品' : '空地'
    return `<button type="button" data-plan="plot-${i}" aria-label="第${1 + Math.floor(i / 12)}排第${1 + (i % 12)}格，${name}" class="${lighted ? 'hp-lit' : ''}" ${hand ? 'style="background:' + palette[col[col.length - 1]] + '"' : ''}>${hand ? col.length : ''}</button>`
  })
  const zone =
    area < 0 || area === 1
      ? ''
      : `<span class="hp-zone" style="grid-area: ${zones[area].y + 1} / ${zones[area].x + 1} / 13 / 13"></span>`
  const coast = `<aside aria-label="东岸"><b>东岸</b>${book.open.length ? icon(Ship, 18) : ''}</aside>`
  const flare = book.rockets.length ? '<div class="hp-show" aria-hidden="true"><i></i><i></i><i></i></div>' : ''
  return `<div class="hp-island ${book.rockets.length ? 'hp-night' : ''}">
      <div class="hp-land"><div class="hp-cells">${cells.join('')}</div>
      <div class="hp-buildings">${zone}${districts.map((d) => tile(d, d === old ? 'hp-selected' : '')).join('')}
      ${ghost ? tile(ghost, 'hp-ghost ' + (invalid ? 'hp-invalid' : '')) : ''}</div>${flare}</div>${coast}</div>`
}

export function mountPlanner(host: HTMLElement, options: Options) {
  const { grid, districts, capacity, mastered } = options
  const history: { grid: number[][]; districts: District[] }[] = []
  let expert = false
  const goals = (list: District[]) => (expert ? challengesFor(list) : services(list))
  const titles = () => (expert ? challenges : routes)
  const firstRoute = () => {
    const unfinished = goals(districts).steps.findIndex((n) => n < 3)
    return unfinished < 0 ? 2 : unfinished
  }
  let route = firstRoute()
  function suggested(kind: Kind, turn?: number) {
    const candidates = recommend(kind, grid, districts, old, turn)
    if (!expert || route === 1) return candidates
    return candidates.filter((d) => inZone(d, route))
  }
  let mode: 'place' | 'inspect' | 'move' | 'replace' | 'remove' = 'place'
  let old: District | undefined,
    draft: District,
    note = ''
  let choices: District[] = []
  let cursor = 0
  function select(kind: Kind) {
    choices = suggested(kind)
    cursor = 0
    draft = choices[0] ?? { kind, at: plans[kind].home, turn: 0 }
    if (mode === 'replace' && old) {
      const atOld = clampSite({ ...draft, at: old.at })
      if (!fits(atOld, grid, old)) draft = atOld
    }
  }
  function reset() {
    old = undefined
    mode = 'place'
    select(goals(districts).next[route])
  }
  function render() {
    const cur = goals(districts)
    const names = titles(),
      rules = expert ? challengeRules : routeRules
    const plan = plans[draft.kind],
      free = capacity - districts.length
    const inspect = mode === 'inspect',
      remove = mode === 'remove'
    const locked = mastered < plan.needs,
      full = free <= 0 && !old
    const error = fits(draft, grid, old)
    const same = !!old && old.at === draft.at && old.kind === draft.kind && old.turn === draft.turn
    const { w, h } = bounds(draft)
    const others = districts.filter((d) => d !== old)
    const proposed = others.concat(remove ? [] : [draft])
    const after = goals(proposed)
    const lost = names.filter((_, i) => cur.steps[i] === 3 && after.steps[i] !== 3)
    if (old) {
      const otherGoals = expert ? services : challengesFor
      const from = otherGoals(districts).steps,
        to = otherGoals(proposed).steps
      lost.push(...(expert ? routes : challenges).filter((_, i) => from[i] === 3 && to[i] < 3))
    }
    const gained = names.filter((_, i) => cur.steps[i] !== 3 && after.steps[i] === 3)
    const showGhost = !inspect && !remove
    let detail = measureSite(draft, others) || plan.tip
    if (locked) detail = `独立验收 ${plan.needs} 项解锁${plan.name}，还差 ${plan.needs - mastered} 项。`
    else if (inspect) detail = '选搬迁或改建，可以先看效果。拆除会归还 1 个名额。'
    else if (remove) detail = '拆除整栋后会归还 1 个名额。'
    else if (error) detail = choices.length ? error : '这里没有合适的空地了。试试旋转图纸，或把旧建筑搬开。'
    else if (mode === 'move' && same) detail = '点一块空地，或点「选址」找新位置。'
    else if (mode === 'replace' && same) detail = '从下面选一张新图纸，原建筑会保留到你确认。'
    else if (expert && !inZone(draft, route)) detail = '这块地在框外，建在这里不计入当前挑战。'
    else if (gained.length) detail = `在这里建好，就能点亮「${gained.join('」「')}」！`
    else if (expert && route === 1 && draft.kind === 'inn')
      detail = '让两座客栈各有一条边碰到同一个花园，记得留出灯塔的位置。'

    if (lost.length && !locked && (!error || remove))
      detail = `「${lost.join('」「')}」会暂停。${remove ? '拆除后归还名额。' : '确认后才会动工。'}`
    if (old?.lit && (remove || (mode === 'replace' && old.kind !== draft.kind)) && !error && !locked)
      detail += '原来的彩灯也会取下。'
    const supplyTarget = inspect ? old : mode === 'place' ? districts[districts.length - 1] : undefined
    const supplyButton =
      options.supply && supplyTarget
        ? btn(
            'supply',
            supplyTarget.lit
              ? '已挂灯 · 再次备料'
              : inspect
                ? '给这栋楼备料'
                : '给刚建的' + plans[supplyTarget.kind].name + '备料',
            Package,
            'hp-supply',
          )
        : ''
    const routeButtons = names
      .map(
        (name, i) =>
          `<button type="button" data-plan="route-${i}" aria-pressed="${route === i}" title="${rules[i]}">
      ${icon(cur.steps[i] === 3 ? Check : [Ship, Flower2, Sparkles][i], 18)}<span>${name}</span><small>${cur.steps[i]}/3</small></button>`,
      )
      .join('')
    const goods = kinds
      .map((k) => {
        const p = plans[k]
        return `<button type="button" data-plan="kind-${k}" aria-label="${p.name}${p.needs > mastered ? '，独立验收 ' + p.needs + ' 项解锁' : ''}" aria-pressed="${k === draft.kind}" style="--tile:${p.tint}">
      ${thumbnail(k, k === draft.kind ? draft.turn : 0)}<span>${p.name}</span>
      ${p.needs > mastered ? '<small>' + icon(LockKeyhole, 12) + p.needs + '</small>' : ''}</button>`
      })
      .join('')
    const controls = inspect
      ? btn('move', '搬迁', Move) + btn('replace', '改建', Replace) + btn('remove', '拆除', Trash2, 'hp-danger')
      : remove
        ? btn('cancel', '先保留') + btn('commit', '确认拆除', Trash2, 'hp-danger')
        : btn('rotate', '旋转', RotateCw, '', draft.kind === 'beacon') +
          btn('auto', '选址', MapPin, '', choices.length === 0) +
          (locked || full
            ? btn('unlock', locked ? '去验收' : '赢名额', ArrowRight, 'hp-go')
            : btn(
                'commit',
                mode === 'move' ? '确认搬迁' : mode === 'replace' ? '确认改建' : '一键建造',
                Hammer,
                'hp-go',
                !!error || same,
              ))
    const target = inspect
      ? '已建'
      : remove
        ? '拆除'
        : mode === 'move'
          ? '搬迁'
          : mode === 'replace'
            ? '改建'
            : '预览'
    const hint =
      inspect || remove ? '点空地退出' : mode === 'place' ? '点空地选址，点建筑搬迁。' : '原建筑保留到确认。'
    const status = full ? '名额用完了。首过和独立验收各加 1 个。' : '首过和独立验收各得 1 个名额。'
    host.innerHTML = `<div class="hp-planner">
      <div class="hp-summary"><b>可建 ${Math.max(0, free)} 栋</b><span><span>已建 ${districts.length}</span> <span>验收 ${mastered}</span></span>${btn('expert', expert ? '基础规划' : '规划挑战', undefined, 'hp-toggle')}${btn('study', '接工程单', ArrowRight, 'hp-order')}</div>
      <div class="hp-routes">${routeButtons}</div>
      <div class="hp-goal">${rules[route]}</div>
      <div class="hp-layout">
        <div class="hp-map">${mapHtml(grid, districts, old, showGhost ? draft : undefined, !!error, expert ? route : -1)}
          <div class="hp-caption"><span>${hint}</span>${btn('undo', '撤销', Undo2, '', !history.length)}</div>
        </div>
        <div class="hp-tools">
          <div class="hp-info ${lost.length || (error && !remove) ? 'hp-warn' : ''}" role="status">
            <div><strong>${target} · ${plan.name}</strong><span>${w} × ${h} = ${w * h} 格　${draft.turn * 90}°</span>${old && !remove ? btn('cancel', '取消') : ''}</div>
            <p>${note || detail}</p>
          </div>
          <div class="hp-controls">${controls}</div>
          ${inspect ? supplyButton : ''}
          <div class="hp-plans">${goods}${btn('manual', '自由搭', Grid2X2, 'hp-manual')}</div>
          <div class="hp-footer"><div><b>${summary(services(districts))}</b><p>${status}</p></div>${btn('view', '看实景', Eye)}</div>
          ${inspect ? '' : supplyButton}
        </div>
      </div>
    </div>`
  }

  function commit() {
    const next = mode === 'remove' ? undefined : draft
    const before = goals(districts)
    const snapshot = { grid: grid.map((s) => s.slice()), districts: districts.slice() }
    if (!construct(grid, districts, capacity, mastered, next, old)) {
      note = '还不能动工。换块空地，或接工程单赢名额。'
      return
    }
    history.push(snapshot)
    if (history.length > 50) history.shift()
    options.save()
    const result = goals(districts)
    const newRoutes = titles().filter((_, i) => before.steps[i] < 3 && result.steps[i] === 3)
    const lost = titles().filter((_, i) => before.steps[i] === 3 && result.steps[i] < 3)
    const done = mode === 'move' ? '搬好了' : mode === 'remove' ? '已拆除' : mode === 'replace' ? '已改建' : '建好了'
    note = plans[draft.kind].name + done + '！'
    if (newRoutes.length) note += newRoutes.join('、') + (expert ? '挑战成功！' : '开通啦！')
    else if (lost.length) note += lost.join('、') + '已暂停。'
    else if (mode === 'remove') note += '已归还 1 个名额。'
    else if (result.steps[route] > before.steps[route]) note += '下一步试试' + plans[result.next[route]].name + '。'
    else note += plans[draft.kind].tip
    if (result.steps[route] === 3) route = firstRoute()
    reset()
  }

  function action(key: string) {
    note = ''
    const [verb, arg] = key.split('-')
    if (verb === 'supply') {
      const target = mode === 'inspect' ? old : districts[districts.length - 1]
      if (target) options.supply?.(target)
      return
    }
    if (verb === 'unlock') return options.study()
    if (verb === 'study' || verb === 'manual' || verb === 'view') return options[verb]()
    if (verb === 'expert') {
      expert = !expert
      route = firstRoute()
      reset()
      if (expert) note = '还是同一片工地。试着搬迁或旋转，在有限的地块里完成新目标。'
    }
    if (verb === 'route') {
      route = Number(arg)
      reset()
    }
    if (verb === 'kind') {
      if (mode !== 'replace') {
        old = undefined
        mode = 'place'
      }
      select(arg as Kind)
    }
    if (verb === 'plot') {
      const i = Number(arg)
      const occupant = districts.find((d) => isOccupied([d], i))
      if (mode === 'place' || mode === 'inspect' || mode === 'remove') {
        if (occupant) {
          mode = 'inspect'
          old = occupant
          draft = { ...old }
        } else {
          if (mode !== 'place') reset()
          draft = clampSite({ ...draft, at: i })
        }
      } else draft = clampSite({ ...draft, at: i })
    }
    if (verb === 'cancel') reset()
    if (verb === 'move' && old) {
      mode = 'move'
      select(old.kind)
      draft = { ...old }
    }
    if (verb === 'replace' && old) {
      mode = 'replace'
      select(old.kind === 'garden' ? 'store' : 'garden')
    }
    if (verb === 'remove' && old) mode = 'remove'
    if (verb === 'rotate') {
      draft = clampSite({ ...draft, turn: (draft.turn + 1) % 4 })
      choices = suggested(draft.kind, draft.turn)
      cursor = 0
    }
    if (verb === 'auto' && choices.length) {
      const c = choices[cursor]
      if (c.at === draft.at && c.turn === draft.turn) cursor = (cursor + 1) % choices.length
      draft = choices[cursor]
    }
    if (verb === 'commit') commit()
    if (verb === 'undo' && history.length) {
      const copy = history.pop()!
      grid.splice(0, grid.length, ...copy.grid)
      districts.splice(0, districts.length, ...copy.districts)
      options.save()
      route = firstRoute()
      reset()
      note = '已撤销上一次整栋操作。'
    }
    render()
  }

  host.onclick = (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-plan]')
    if (!b || b.disabled) return
    const focus = b.matches(':focus-visible'),
      key = b.dataset.plan!
    action(key)
    if (focus)
      host.querySelector<HTMLButtonElement>('button[data-plan="' + key + '"]')?.focus({ preventScroll: true })
  }
  reset()
  render()
}
