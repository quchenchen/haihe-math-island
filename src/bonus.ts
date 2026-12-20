import { numberField, choices, type Job } from './jobs/types.ts'
export const extraNames = ['一亿张纸有多高', '宝藏在哪里', '鸡兔同笼', '海河灯会']
export function extra(i: number): Job {
  if (i === 0)
    return {
      title: extraNames[i],
      prompt: '把 100 张同样厚的纸压紧，量出厚度 1 厘米。照这样推算，1 亿张摞起来有多高？',
      hints: ['先算一亿张里有多少个 100 张。', '每一份厚 1 厘米。100 厘米合 1 米，1000 米合 1 千米。'],
      why: '一亿除以 100，得到 100 万份。100 万厘米是 1 万米，合 10 千米。',
      mount(el) {
        const a = numberField(el, '先分成', '份'),
          b = numberField(el, '总高度', '米'),
          c = numberField(el, '合', '千米')
        return () =>
          a() !== 1000000
            ? '先看看每一份有几张纸。'
            : b() !== 10000
              ? '从厘米换到米，需要除以几？'
              : c() === 10 || '最后一步，把米换成千米。'
      },
    }
  if (i === 1)
    return {
      title: extraNames[i],
      prompt:
        '北在上，东在右。每格 50 米。从红旗出发，先向西 150 米，再向北 100 米，最后向东 50 米。点亮沿路经过的每一格。',
      hints: ['向西走 150 米，就是往左走 3 格。', '拐弯后往上走 2 格，最后向右走 1 格。'],
      why: '一共走了 6 格，路程 300 米。宝藏在红旗以西 2 格、以北 2 格的位置。',
      mount(el) {
        const grid = document.createElement('div')
        grid.className = 'treasure-path'
        el.append(grid)
        const trail = [33]
        const show = () => {
          grid.querySelectorAll('button').forEach((b, i) => {
            const j = trail.indexOf(i)
            b.innerText = i === 33 ? '旗' : j === -1 ? '' : String(j)
            b.classList.toggle('visited', j !== -1)
          })
        }
        for (let i = 0; i < 42; i++) {
          const b = document.createElement('button')
          b.onclick = () => {
            const j = trail.indexOf(i)
            if (j !== -1) trail.splice(j + 1)
            else if (trail.length <= 6) trail.push(i)
            show()
          }
          grid.append(b)
        }
        show()
        const msg = document.createElement('small')
        msg.textContent = '点走过的格子退回那一步，点旗重新出发。'
        el.append(msg)
        return () => trail.join() === '33,32,31,30,23,16,17' || '每次只能走一格。先找出两次转弯的位置。'
      },
    }
  if (i === 2)
    return {
      title: extraNames[i],
      prompt: '农场里鸡和兔一共 35 只，共有 94 只脚。如果先把它们全看成鸡，再把一些鸡换成兔，能还原这个农场吗？',
      hints: ['35 只都当作鸡，共 70 只脚。还差几只脚？', '每把一只鸡换成兔，脚就增加 2 只。把脚的差除以 2。'],
      why: '94 − 35 × 2 = 24。每次增加 2 只脚，所以兔有 12 只，鸡有 23 只。验算 12 × 4 + 23 × 2 = 94。',
      mount(el) {
        const a = numberField(el, '全当成鸡还差', '只脚'),
          b = numberField(el, '兔', '只'),
          c = numberField(el, '鸡', '只')
        return () =>
          a() !== 24
            ? '先算假设的总脚数，再求差。'
            : b() + c() !== 35
              ? '鸡和兔的总数还没对上。'
              : b() * 4 + c() * 2 === 94 || '总只数对了，脚的数量还要再核对一下。'
      },
    }
  return {
    title: extraNames[i],
    prompt:
      '灯会搭 24 座花门，每座用 115 盏灯。仓库原有 800 盏，又运来 16 箱，每箱 125 盏。花门搭好后还剩多少盏？选好计划再算。',
    hints: [
      '先算花门一共要用多少盏，再算仓库一共有多少盏。',
      '每箱的灯数乘箱数，再加原来的灯数。最后减去用掉的总数。',
    ],
    why: '需要 24 × 115 = 2760 盏。仓库共有 800 + 16 × 125 = 2800 盏。搭好后还剩 40 盏。',
    mount(el) {
      const c = choices(el, ['800 + 16 × 125 − 24 × 115', '(800 + 16) × 125 − 24 × 115', '24 × 115 − 16 × 125 + 800'])
      const a = numberField(el, '共需', '盏'),
        b = numberField(el, '还剩', '盏')
      return () =>
        c() !== 0
          ? '箱数和灯的盏数不能直接相加。先算库存，再减去用量。'
          : a() !== 2760
            ? '看一看 24 座花门要用的灯。'
            : b() === 40 || '把两批灯的总数减去用掉的盏数。'
    },
  }
}
