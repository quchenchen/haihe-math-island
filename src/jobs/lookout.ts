import type { Job } from './types.ts'

// Rows run from the back of the platform to the front. Each digit is the
// height of one stack, with no floating cubes. The cases deliberately leave
// an unobstructed view of every stack (including empty cells) at some turn.
const models = [
  '001111200',
  '100112012',
  '011210200',
  '012112010',
  '010110122',
  '011021220',
  '100100123',
  '010113020',
  '002001311',
  '311011020',
  '001031210',
  '220111011',
  '013120010',
  '223001001',
  '010111032',
  '230011001',
  '112020030',
  '012113001',
  '002132100',
  '010321200',
  '120013010',
  '122011011',
  '100123200',
  '321110100',
] as const

export const lookoutCount = models.length
export function lookoutStacks(seed: number): number[] {
  const index = Number.isSafeInteger(seed) && seed > 0 ? (seed - 1) % models.length : 0
  return Array.from(models[index], Number)
}

export function projectLookout(stacks: readonly number[]): [boolean[], boolean[], boolean[]] {
  const blank = () => Array<boolean>(9).fill(false)
  const front = blank(),
    left = blank(),
    top = blank()
  // +x goes right and +z goes towards the front. Seen from the left
  // (looking along +x), the viewer's right hand points towards +z.
  stacks.forEach((height, i) => {
    const x = i % 3,
      z = Math.floor(i / 3)
    top[i] = height > 0
    for (let y = 0; y < height; y++) {
      const row = 2 - y
      front[row * 3 + x] = true
      left[row * 3 + z] = true
    }
  })
  return [front, left, top]
}

/** Turn the model counterclockwise as seen from above. The marking keys
 * and the player's answer grids always stay in the original coordinates. */
export function turnLookout(stacks: readonly number[], turns: number) {
  const out = Array<number>(9)
  const n = ((turns % 4) + 4) % 4
  stacks.forEach((h, i) => {
    let x = i % 3,
      z = Math.floor(i / 3)
    for (let t = 0; t < n; t++) [x, z] = [z, 2 - x]
    out[z * 3 + x] = h
  })
  return out
}

const names = ['正面', '左面', '上面']
const sides = [
  { title: '正面', fill: '#37bfaa', ink: '#006b64' },
  { title: '右面', fill: '#b8a6ea', ink: '#68578f' },
  { title: '后面', fill: '#a7b4d4', ink: '#516680' },
  { title: '左面', fill: '#61b6ef', ink: '#175b9c' },
] as const
const contour = '#275571'
const steps = [(36 * Math.sqrt(3)) / 2, 18, 36]
function iso(x: number, z: number, h: number) {
  return [180 + (x + z - 3) * steps[0], 174 + (z - x) * steps[1] - h * steps[2]]
}
function face(corners: number[][], fill: string, stroke = contour, width = 1.8) {
  return `<polygon points="${corners.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`
}
function horizontal(x: number, z: number, h: number) {
  return [iso(x, z, h), iso(x + 1, z, h), iso(x + 1, z + 1, h), iso(x, z + 1, h)]
}

function diagram(stacks: readonly number[], turns: number) {
  const heights = turnLookout(stacks, turns)
  const side = (position: number) => sides[(4 + position - turns) % 4]
  const front = side(0),
    left = side(3)
  // Draw the marked platform first, then stacks from the far corner
  // towards the viewer. Shared faces are omitted, including buried tops.
  let drawing = '<path d="M66 181 180 122 294 181 180 243Z" fill="#adcfce" opacity=".45"/>'
  drawing += face([iso(0, 0, 0), iso(0, 3, 0), iso(0, 3, -0.23), iso(0, 0, -0.23)], left.ink)
  drawing += face([iso(0, 3, 0), iso(3, 3, 0), iso(3, 3, -0.23), iso(0, 3, -0.23)], front.ink)
  for (let z = 0; z < 3; z++)
    for (let x = 0; x < 3; x++) {
      drawing += face(horizontal(x, z, 0), (x + z) % 2 ? '#e3f3ef' : '#f9fffc', '#78a69d', 1.2)
    }
  for (let depth = -2; depth <= 2; depth++)
    for (let x = 0; x < 3; x++) {
      const z = depth + x
      if (z < 0 || z > 2) continue
      const i = z * 3 + x
      const height = heights[i]
      if (!height) continue
      for (let h = 0; h < height; h++) {
        if (x === 0 || heights[i - 1] <= h) {
          drawing += face([iso(x, z, h), iso(x, z + 1, h), iso(x, z + 1, h + 1), iso(x, z, h + 1)], left.fill)
        }
        if (z === 2 || heights[i + 3] <= h) {
          drawing += face(
            [iso(x, z + 1, h), iso(x + 1, z + 1, h), iso(x + 1, z + 1, h + 1), iso(x, z + 1, h + 1)],
            front.fill,
          )
        }
      }
      drawing += face(horizontal(x, z, height), '#ffd470')
      drawing += `<polyline points="${[iso(x + 0.1, z + 0.1, height), iso(x + 0.9, z + 0.1, height), iso(x + 0.9, z + 0.9, height)].join(' ')}" fill="none" stroke="#fff2b8" stroke-width="2.4" stroke-linejoin="round"/>`
    }
  // The arrows point IN, from the corresponding observer to the platform.
  for (const [slot, sx, sy] of [
    [0, 1, 1],
    [1, 1, -1],
    [2, -1, -1],
    [3, -1, 1],
  ]) {
    const label = side(slot)
    const angle = (Math.atan2(-sy * 0.57735, -sx) * 180) / Math.PI
    const xpos = 180 + sx * 136,
      ypos = 174 + sy * 61
    drawing += `<g transform="translate(${xpos} ${ypos - sy * 4})">
      <rect x="-31" y="-13" width="62" height="26" rx="10" fill="${label.ink}"/>
      <text x="0" y="5.5" font-size="15.5" text-anchor="middle" fill="white" font-weight="800">${label.title}</text>
      <g transform="translate(${-sx * 27} ${-sy * 16}) rotate(${angle}) scale(.85)">
        <path d="M-8 -3H9V-8L21 0 9 8V3H-8Z" fill="${label.ink}" stroke="white" stroke-width="1.4" stroke-linejoin="round"/>
      </g></g>`
  }
  return drawing
}

function mismatch(view: number, selected: boolean[], answer: boolean[]) {
  const title = names[view]
  if (selected.every((v, i) => v === answer[i])) return ''
  if (!selected.some(Boolean)) return `还要点亮${title}图。每个能看到方块的位置只点一次。`
  if (view === 1 && selected.every((v, i) => v === answer[i + 2 - 2 * (i % 3)]))
    return '左面图像是画反了。站在左面看，从左到右依次是后排、中排、前排。'
  if (view === 2 && selected.every((v, i) => v === answer[6 - 3 * Math.floor(i / 3) + (i % 3)]))
    return '上面图的前后好像颠倒了。靠近正面标牌的一排要放在图的最下方。'
  if (view !== 2 && selected.some((v, i) => v && i < 6 && !selected[i + 3]))
    return `${title}图中间有空隙。方块都落在底板或别的方块上，从下往上点。`
  const extra = selected.filter((v, i) => v && !answer[i]).length
  const missed = answer.filter((v, i) => v && !selected[i]).length
  const detail = extra && missed ? '有格子点错了位置' : extra ? '有多点的格子' : '还少了格子'
  return `${title}图${detail}。${view === 2 ? '同一处叠几层，从上面看都只占一格。' : '同一列里，前后重叠的方块只算一次。'}`
}

function button(label: string, fn: () => void) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.onclick = fn
  return b
}
export function lookout(seed: number): Job {
  const stacks = lookoutStacks(seed)
  const targets = projectLookout(stacks)
  const amount = stacks.reduce((total, n) => total + n, 0)
  const heights = (v: number) => [0, 1, 2].map((col) => targets[v].filter((on, i) => on && i % 3 === col).length)
  const front = heights(0),
    left = heights(1)
  return {
    title: '立体迷阵',
    prompt: `这座小塔用了 ${amount} 块积木。转动底板看清前后，按标牌方向点亮三张图，点错再点一次。`,
    hints: [
      '先回正面。站在绿色标牌处看，每列只画最高的那摞。上面图要把前排放在最下面。',
      `正面图从左数第一列有 ${front[0]} 格。站在蓝色标牌处向里看，左手朝后、右手朝前。左面图从后排开始画。`,
    ],
    why: `正面从左到右的高度是 ${front.join('、')} 格。左面从后到前是 ${left.join('、')} 格。从上面看，${amount} 块积木共占 ${targets[2].filter(Boolean).length} 格。`,
    mount(host) {
      let turns = 0
      const root = document.createElement('section')
      root.className = 'lookout'
      const scene = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      scene.setAttribute('viewBox', Math.max(...stacks) === 2 ? '0 32 360 218' : '0 0 360 250')
      scene.setAttribute('class', 'lookout-scene')
      scene.setAttribute('role', 'img')
      const bar = document.createElement('div')
      bar.className = 'lookout-tools'
      function turn(delta: number) {
        turns = delta ? (turns + delta + 4) % 4 : 0
        scene.innerHTML = diagram(stacks, turns)
        const positions = ['右下', '右上', '左上', '左下']
        scene.setAttribute(
          'aria-label',
          `共 ${amount} 块积木，正面在${positions[turns]}，左面在${positions[(turns + 3) % 4]}`,
        )
      }
      bar.append(
        button('左转 90°', () => turn(1)),
        button('回正面', () => turn(0)),
        button('右转 90°', () => turn(-1)),
      )
      const sheet = document.createElement('div')
      sheet.className = 'lookout-views'
      const responses = names.map((name, view) => {
        const column = document.createElement('div')
        column.className = 'lookout-view'
        const title = document.createElement('strong')
        title.textContent = name
        const cells = document.createElement('div')
        cells.className = 'lookout-cells'
        cells.setAttribute('role', 'group')
        cells.setAttribute('aria-label', name + '图')
        const values = Array<boolean>(9).fill(false)
        for (let i = 0; i < 9; i++) {
          const tile = button('', () => {
            values[i] = !values[i]
            tile.setAttribute('aria-pressed', String(values[i]))
          })
          tile.setAttribute('aria-pressed', 'false')
          tile.setAttribute('aria-label', `${name}图第${1 + Math.floor(i / 3)}行第${1 + (i % 3)}列`)
          cells.append(tile)
        }
        const axis = document.createElement('small')
        axis.textContent = ['左 → 右', '后 → 前', '前排在下'][view]
        column.append(title, cells, axis)
        sheet.append(column)
        return values
      })
      turn(0)
      root.append(scene, bar, sheet)
      host.append(root)
      return () => {
        for (let v = 0; v < 3; v++) {
          const issue = mismatch(v, responses[v], targets[v])
          if (issue) return issue
        }
        return true
      }
    },
  }
}
