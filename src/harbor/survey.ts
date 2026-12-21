import { choices, numberField, type Job, type Maker } from '../jobs/types.ts'

const compass = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
const moves = [-5, -4, 1, 6, 5, 4, -1, -6]
export function voyage(stage: number, seed: number) {
  const heading = ((seed - 1) * 3 + 1) % 8
  const a = 12 + moves[heading] * (stage ? 1 : 2)
  // At a corner the next diagonal would wrap into another row. Turn back along the edge instead.
  const nextHeading = (heading + (!stage && heading % 2 ? 3 : 2)) % 8
  const b = a + moves[nextHeading]
  return { heading, nextHeading, a, b, back: (heading + 4) % 8 }
}

function mapJob(stage: number, seed: number, relative: boolean): Job {
  const { heading, nextHeading, a, b, back } = voyage(stage, seed)
  const depot = stage ? '客栈' : '粮仓'
  const walk = stage ? '1 格' : '2 格'
  const desc = '从码头向' + compass[heading] + '走 ' + walk
  const second = '再向' + compass[nextHeading] + '走 1 格'
  const target = stage ? '灯塔' : '风车'
  return {
    title: relative ? '给返航船指路' : '给' + depot + '选址',
    prompt: relative
      ? '看北箭头。' +
        (stage
          ? target + '在码头的什么方向？站在' + target + '看，码头又在哪个方向？'
          : '从码头望向' + target + '，再从' + target + '望回来。分别选出两个方向。')
      : desc + '，在这里插旗。' + second + '，建一座' + depot + '。按顺序点两处位置，斜走到相邻格也算一步。',
    hints: relative
      ? [
          '第一个方向要从码头出发。先看目标在上方还是下方，再看左、右。',
          '调换观察点和目标，方向就反过来了。可以在图上用手指来回走一趟。',
        ]
      : [
          '图上上北下南、左西右东。遇到斜方向，同一步要同时换行、换列。',
          '先从蓝色码头找到插旗处，再把旗子当成新的起点，不要又从码头出发。',
        ],
    why: relative
      ? '从码头去' +
        target +
        '是' +
        compass[heading] +
        '，从' +
        target +
        '回来是' +
        compass[back] +
        '。起点和终点交换，两个方向正好相反。'
      : desc +
        '到第 ' +
        (Math.floor(a / 5) + 1) +
        ' 行第 ' +
        ((a % 5) + 1) +
        ' 列。以旗子为起点，' +
        second +
        '到第 ' +
        (Math.floor(b / 5) + 1) +
        ' 行第 ' +
        ((b % 5) + 1) +
        ' 列。',
    mount(host) {
      const map = document.createElement('div')
      map.className = 'sv-panel'
      map.innerHTML =
        '<div class="sv-key"><b>海河 · 北岸</b><span>西　↑ 北　东</span></div><div class="sv-grid"></div>'
      host.append(map)
      const grid = map.querySelector<HTMLElement>('.sv-grid')!
      const selected: number[] = []
      function paint() {
        grid.querySelectorAll('button').forEach((el, i) => {
          const place =
            i === 12
              ? '码头'
              : relative && i === a
                ? target
                : selected[0] === i
                  ? '插旗'
                  : selected[1] === i
                    ? depot
                    : ''
          el.innerHTML = place ? '<i></i><b>' + place + '</b>' : ''
          el.className = place === '码头' ? 'sv-port' : place === '插旗' ? 'sv-flag' : place ? 'sv-house' : ''
          el.setAttribute('aria-label', '第' + (Math.floor(i / 5) + 1) + '行第' + ((i % 5) + 1) + '列' + place)
          el.setAttribute('aria-pressed', String(selected.includes(i)))
        })
      }
      for (let i = 0; i < 25; i++) {
        const el = document.createElement('button')
        el.type = 'button'
        el.disabled = relative || i === 12
        el.onclick = () => {
          const old = selected.indexOf(i)
          if (old !== -1) selected.splice(old)
          else {
            if (selected.length === 2) selected.pop()
            selected.push(i)
          }
          paint()
        }
        grid.append(el)
      }
      paint()
      if (relative) {
        const read = (caption: string) => {
          const label = document.createElement('b')
          label.textContent = caption
          host.append(label)
          const pick = choices(host, compass)
          host.lastElementChild!.classList.add('sv-dir')
          return pick
        }
        const out = read('码头 → ' + target),
          home = read(target + ' → 码头')
        return () =>
          out() < 0 || home() < 0
            ? '去程和回程各选一次方向。'
            : out() !== heading
              ? '站到码头，再沿着方格看看目标在哪边。'
              : home() === back || '回来时要把刚才的两个位置调换。'
      }
      map.insertAdjacentHTML('beforeend', '<div class="sv-hint">点旗重选两步，点别处移动' + depot + '。</div>')
      return () =>
        selected.length < 2
          ? '先插旗，再选一处用地。'
          : selected[0] !== a
            ? '先核对旗子。从码头出发，沿着指定方向逐格数。'
            : selected[1] === b || '旗子对了！第二步从旗子走，点新地块就能换位置。'
    },
  }
}

export function cargoChart(stage: number, seed: number) {
  const unit = [2, 5, 10][(seed - 1) % 3]
  // The largest increase, highest afternoon and largest total are deliberately different where possible.
  const rows = stage
    ? [
        [6, 4],
        [1, 6],
        [3, 5],
      ]
    : [
        [5, 4],
        [1, 5],
        [4, 6],
      ]
  const data = rows.map((_, i) => rows[(i + seed - 1) % 3])
  const missing = (seed + (stage ? 1 : 0)) % 3
  const field = stage ? 0 : 1
  const scores = data.map(([m, p]) => (stage ? m + p : p - m))
  const winner = scores.indexOf(Math.max(...scores))
  return { data, unit, missing, field, winner, scores }
}
function chartJob(stage: number, seed: number): Job {
  const { data, unit, missing, field, winner, scores } = cargoChart(stage, seed)
  const place = ['直沽', '棉三', '金茂']
  const value = data[missing][field] * unit
  const time = stage ? '上午' : '下午'
  const kind = stage ? '全天总箱数最多' : '下午比上午增加最多'
  return {
    title: '派出补给船',
    prompt:
      place[missing] +
      time +
      '运了 ' +
      value +
      ' 箱。帮它补好条形图，再把船派到' +
      kind +
      '的码头，填出那里的' +
      (stage ? '总箱数' : '增加量') +
      '。',
    hints: [
      '先看图例确定早晚，再看纵轴每一格表示几箱。',
      stage
        ? '同一站上午加下午，算出三站各自的总量，比一比。'
        : '同一站用下午减上午。只比下午的条形，可能会把船派错。',
    ],
    why:
      '一格 ' +
      unit +
      ' 箱，' +
      value +
      ' 箱要画 ' +
      value / unit +
      ' 格。' +
      place
        .map(
          (name, i) => name + (stage ? '共' : scores[i] < 0 ? '减少' : '增加') + Math.abs(scores[i] * unit) + ' 箱',
        )
        .join('，') +
      '。所以船开去' +
      place[winner] +
      '。',
    mount(host) {
      let height = 0
      const plot = document.createElement('div')
      plot.className = 'sv-panel'
      plot.innerHTML =
        '<div class="sv-key"><b>货运量（箱）</b><span><i></i>上午　<i></i>下午</span></div><div class="sv-plot">' +
        Array.from(
          { length: 7 },
          (_, i) => '<div class="sv-line" style="bottom:' + (i * 100) / 6 + '%"><span>' + i * unit + '</span></div>',
        ).join('') +
        data
          .map(
            (pair, i) =>
              '<div class="sv-pair">' +
              pair
                .map((x, j) =>
                  i === missing && j === field
                    ? '<button type="button" class="sv-missing" aria-label="点按补图"><i></i></button>'
                    : '<i aria-label="' +
                      place[i] +
                      (j ? '下午' : '上午') +
                      x +
                      '格" style="height:' +
                      (x * 100) / 6 +
                      '%"></i>',
                )
                .join('') +
              '<b>' +
              place[i] +
              '</b></div>',
          )
          .join('') +
        '</div><div class="sv-adjust"><button type="button" aria-label="降低一格">−</button><output></output><button type="button" aria-label="升高一格">＋</button></div>'
      host.append(plot)
      const [bar, down, up] = plot.querySelectorAll('button')
      function set(next: number) {
        height = Math.min(6, Math.max(0, next))
        bar.querySelector('i')!.style.height = (height * 100) / 6 + '%'
        down.disabled = height === 0
        up.disabled = height === 6
        plot.querySelector('output')!.textContent = place[missing] + time + ' ' + height + ' 格'
      }
      down.onclick = () => set(height - 1)
      up.onclick = () => set(height + 1)
      bar.onclick = (e) => {
        const rect = bar.getBoundingClientRect()
        set(Math.round(((rect.bottom - e.clientY) * 6) / rect.height))
      }
      set(0)
      const dest = choices(host, place)
      const result = numberField(host, stage ? '该站全天' : '该站增加', '箱')
      return () =>
        height !== data[missing][field]
          ? '用箱数除以每格的箱数，给虚线框里的条形调高度。'
          : dest() < 0
            ? '点选补给船的目的地。'
            : dest() !== winner
              ? stage
                ? '两根条加起来比较，不只看一根。'
                : '一根比另一根高多少？比较三站增加的格数。'
              : result() === scores[winner] * unit ||
                '码头选对了。再把' + (stage ? '总格数' : '多出的格数') + '换成箱数。'
    },
  }
}

function estimateJob(stage: number, seed: number): Job {
  const count = [100, 200, 500][(seed - 1) % 3]
  const cm = [1, 2, 3, 4][(seed + stage - 1) % 4] * (count / 100)
  const groups = 100000000 / count
  const km = (groups * cm) / 100000
  const trips = [2, 10, 5][seed % 3]
  return {
    title: stage ? '分送一亿张票' : '一亿张船票有多高',
    prompt: stage
      ? '把 1 亿张同样厚的船票平分给 ' + trips + ' 座码头。每座码头的票摞起来有多高？'
      : '用这一摞船票的厚度来估计，1 亿张同样厚的船票摞起来有多高？',
    hints: [
      '看看实测的一摞有多少张。一亿里面有多少个这样的一摞？',
      '先把摞数乘每摞的厘米数。100 厘米是 1 米，1000 米是 1 千米。' + (stage ? '最后平均分给各码头。' : ''),
    ],
    why:
      '1 亿张分成 ' +
      groups +
      ' 摞，共 ' +
      groups * cm +
      ' 厘米，合 ' +
      km +
      ' 千米。' +
      (stage
        ? '每站分到 ' + km + ' ÷ ' + trips + ' = ' + km / trips + ' 千米。'
        : '反过来把千米换成厘米，就能核对厚度。'),
    mount(host) {
      host.innerHTML =
        '<div class="sv-panel sv-sample"><div aria-hidden="true"></div><b>实测一摞<br>' +
        count +
        ' 张 · ' +
        cm +
        ' 厘米</b></div>'
      const stacks = numberField(host, '全部船票共', '摞')
      const high = numberField(host, '全部摞起来', '米')
      const end = numberField(host, stage ? '每座码头' : '合起来', '千米')
      return () =>
        stacks() !== groups
          ? '用总张数除以一摞的张数，求的是所有码头的总摞数。'
          : high() !== km * 1000
            ? '总摞数乘每摞的厚度，记得厘米换成米。'
            : end() === km / (stage ? trips : 1) || (stage ? '总高度先换成千米，再平均分。' : '1000 米合 1 千米。')
    },
  }
}
export const survey: Maker = (group, stage, seed) =>
  group === 0 ? chartJob(stage, seed) : group === 1 ? estimateJob(stage, seed) : mapJob(stage, seed, group === 2)
