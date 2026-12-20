import type { Job } from './types.ts'

// Each row runs from the west edge to the mirror line. One letter represents one square.
const plans = [
  { name: '海河双塔桥', left: ['.R..', '.S..', 'TST.', '.S.T', 'BRBB', '.S..'] },
  { name: '津门观景塔', left: ['...G', '..RR', '.TYT', '..SS', '..TW', '.TBB'] },
  { name: '海河红砖楼', left: ['...T', '..TT', '.TRW', 'TSRS', 'RWRR', 'BSBR'] },
  { name: '河岸小洋楼', left: ['..R.', '.RTR', '.TST', 'TRRR', 'SWSW', 'BRBT'] },
]
const moves = [
  { label: '右', dx: 1, dy: 0, arrow: '→' },
  { label: '下', dx: 0, dy: 1, arrow: '↓' },
  { label: '左', dx: -1, dy: 0, arrow: '←' },
  { label: '上', dx: 0, dy: -1, arrow: '↑' },
]
const cols = 8,
  rows = 6,
  half = cols / 2,
  pad = 2
export function mirrorPlan(seed: number) {
  const turn = (Math.max(1, Math.floor(seed)) - 1) % 32
  const index = turn % 4,
    round = Math.floor(turn / 4)
  const building = plans[index]
  const move = moves[(index + round) % 4]
  const distance = 2 - ((index + Math.floor(round / 4)) % 2)
  const tiles = building.left.flatMap((row) => [...row, ...[...row].reverse()])
  return { name: building.name, tiles, dx: move.dx * distance, dy: move.dy * distance, distance, label: move.label }
}

type Plan = ReturnType<typeof mirrorPlan>

// Answers use absolute row-major indices on the 8 x 6 drawing board.
// The drawing remains in the same coordinate system while the finished building moves.
export function mirrorResult(plan: Plan, painted: ReadonlySet<number>, dx: number, dy: number): true | string {
  for (const id of painted) {
    if (!Number.isInteger(id) || id < 0 || id >= rows * cols || id % cols < half) return '只在对称轴右边补方块。'
  }
  for (let row = 0; row < rows; row++) {
    let extra = 0,
      missing = 0
    for (let x = half; x < cols; x++) {
      const id = row * cols + x,
        exists = plan.tiles[id] !== '.'
      if (painted.has(id) && !exists) extra++
      if (!painted.has(id) && exists) missing++
    }
    if (extra || missing) {
      const detail = extra && missing ? '有方块放错了位置' : extra ? '多了方块' : '还缺方块'
      return `从上往下第 ${row + 1} 行${detail}。从中线向两边数一数。`
    }
  }
  if (dx === plan.dx && dy === plan.dy) return true
  if (!dx && !dy) return `两边已经对称。点箭头把整座建筑向${plan.label}平移 ${plan.distance} 格。`
  if (plan.dx ? dy !== 0 || dx * plan.dx < 0 : dx !== 0 || dy * plan.dy < 0)
    return `看看虚线标出的原址。只向${plan.label}平移，不要走斜线。`
  return Math.abs(dx + dy) > plan.distance ? '方向正确，移得有点远了，往回退一格。' : '方向正确，再数一数还差几格。'
}

function element(host: HTMLElement, cls: string, text = '') {
  const div = document.createElement('div')
  div.className = 'mirror-' + cls
  div.textContent = text
  host.append(div)
  return div
}
function control(host: HTMLElement, label: string, text: string) {
  const b = document.createElement('button')
  b.type = 'button'
  b.setAttribute('aria-label', label)
  b.textContent = text
  host.append(b)
  return b
}
function coordinate(n: number) {
  if (!n) return '原位'
  return String(Math.abs(n)) + ' 格'
}

export function mirror(seed: number): Job {
  const plan = mirrorPlan(seed)
  const instruction = `向${plan.label}平移 ${plan.distance} 格`
  return {
    title: '海河建筑师',
    prompt: `点红线右边的格子，补齐${plan.name}。点错可再点一下。两边对称后，把整座建筑${instruction}。`,
    hints: [
      '找同一行的伙伴。从红线往左数第几格，就在右边数第几格。',
      '补好后，看虚线留下的原址。每点一次箭头，所有方块一起移动一格。',
    ],
    why: `${plan.name}建好了！对应的方块离对称轴一样远。平移时，每个方块都向${plan.label}移动 ${plan.distance} 格，整座建筑的形状和大小不变。`,
    mount(host) {
      let dx = 0,
        dy = 0
      const painted = new Set<number>()
      const root = element(host, 'work')
      const label = element(root, 'label', '对称轴')
      const canvas = element(root, 'board')
      const status = element(root, 'note', '先补图，完成后会出现方向键。')
      status.setAttribute('role', 'status')
      const tileClass = (n: number) => 'mirror-tile mirror-' + plan.tiles[n]
      const check = () => mirrorResult(plan, painted, dx, dy)

      function translate() {
        label.textContent = '第二步　' + instruction
        label.className = 'mirror-order'
        canvas.className = 'mirror-board mirror-move'
        canvas.replaceChildren()
        const shadow = element(canvas, 'original')
        const model = element(canvas, 'model')
        plan.tiles.forEach((kind, i) => {
          element(shadow, kind === '.' ? 'void' : 'ghost')
          const cell = element(model, 'void')
          if (kind !== '.') cell.className = tileClass(i)
        })
        const actions = element(root, 'actions')
        const buttons = moves.map(({ dx: a, dy: b, label, arrow }) => {
          const key = control(actions, '向' + label + '移一格', arrow)
          key.onclick = () => {
            dx = Math.max(-pad, Math.min(pad, dx + a))
            dy = Math.max(-pad, Math.min(pad, dy + b))
            update()
          }
          return key
        })
        const reset = control(actions, '回到原址', '归位')
        reset.onclick = () => {
          dx = dy = 0
          update()
        }
        function update() {
          model.style.transform = `translate(${(dx * 100) / cols}%,${(dy * 100) / rows}%)`
          buttons.forEach(
            (key, i) => (key.disabled = Math.abs(dx + moves[i].dx) > pad || Math.abs(dy + moves[i].dy) > pad),
          )
          const detail = [
            dx ? (dx > 0 ? '向右' : '向左') + coordinate(dx) : '',
            dy ? (dy > 0 ? '向下' : '向上') + coordinate(dy) : '',
          ].filter(Boolean)
          status.textContent = detail.length ? '离原址　' + detail.join('、') : '对称完成！点箭头，每次移一格。'
          reset.disabled = !dx && !dy
        }
        update()
        buttons[0].focus({ preventScroll: true })
      }

      plan.tiles.forEach((kind, id) => {
        const x = id % cols,
          y = Math.floor(id / cols)
        if (x < half) {
          const cell = element(canvas, 'void')
          if (kind !== '.') cell.className = tileClass(id)
          cell.setAttribute(
            'aria-label',
            `左半边第${y + 1}行，离轴第${half - x}格，${kind === '.' ? '空' : '有方块'}`,
          )
          return
        }
        const b = control(canvas, `右半边第${y + 1}行，离轴第${x - half + 1}格`, '')
        b.className = 'mirror-space'
        b.setAttribute('aria-pressed', 'false')
        b.onclick = () => {
          if (painted.has(id)) painted.delete(id)
          else painted.add(id)
          b.setAttribute('aria-pressed', String(painted.has(id)))
          b.className = !painted.has(id) ? 'mirror-space' : kind === '.' ? 'mirror-tile mirror-S' : tileClass(id)
          if (mirrorResult(plan, painted, plan.dx, plan.dy) === true) translate()
          else status.textContent = `已放 ${painted.size} 块，看看两边是否对称。`
        }
      })
      return check
    },
  }
}
