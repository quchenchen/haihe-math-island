import { numberField, type Job } from '../jobs/types.ts'
import { layout, plans, type District } from './planner-model.ts'

export const supplyTopic = (d: District) =>
  ['pier', 'store'].includes(d.kind) ? 19 : ['cafe', 'garden'].includes(d.kind) ? 20 : 21

// The tray uses the exact material stacks, after rotating the actual building.
export function manifest(d: District, stage: number, seed: number) {
  const layers = layout(d.kind, d.turn)
  const blocks = layers.flat().reduce((n, s) => n + s.length, 0)
  const per = stage ? 3 + (seed % 3) : 1 + ((seed - 1) % 3)
  const count = blocks * per,
    price = 9 + ((seed * 7) % 14)
  const reduction = 2 + (seed % 4),
    coupon = 2 + (seed % 5)
  const buy = 2 + (seed % 3),
    packs = Math.floor(count / (buy + 1))
  return {
    layers,
    per,
    blocks,
    count,
    price,
    amount: count * price,
    reduction,
    coupon,
    saved: count * reduction + coupon,
    buy,
    packs,
    paid: count - packs,
  }
}

export function supplyJob(d: District, stage: number, seed: number): Job {
  const id = supplyTopic(d)
  const { layers, per, blocks, count, price, amount, reduction, coupon, saved, buy, packs, paid } = manifest(
    d,
    stage,
    seed,
  )
  const name = plans[d.kind].name
  const money =
    id === 19
      ? stage
        ? '总共花了 ' + amount + ' 元。算出每片单价。'
        : '每片 ' + price + ' 元。一共要付多少钱？'
      : id === 20
        ? '原价每片 ' +
          price +
          ' 元，现在每片减 ' +
          reduction +
          ' 元，整单再减 ' +
          coupon +
          ' 元。' +
          (stage ? '最后实付多少元？' : '一共便宜多少元？')
        : '买 ' +
          buy +
          ' 片赠 1 片，可以叠加，也可以少领。' +
          (stage ? '每片 ' + price + ' 元，最省要花多少元？' : '至少要付多少片的钱？')
  const prompt = '按你建的' + name + '备灯片，每块积木配 ' + per + ' 片。图上数字是每一格的积木层数。' + money
  const why =
    layers
      .flat()
      .map((s) => s.length)
      .join(' ＋ ') +
    ' = ' +
    blocks +
    '（块），共需 ' +
    blocks +
    ' × ' +
    per +
    ' = ' +
    count +
    ' 片。' +
    (id === 19
      ? stage
        ? amount + ' ÷ ' + count + ' = ' + price + ' 元/片。'
        : count + ' × ' + price + ' = ' + amount + ' 元。'
      : id === 20
        ? '省下 ' +
          count +
          ' × ' +
          reduction +
          ' ＋ ' +
          coupon +
          ' = ' +
          saved +
          ' 元。' +
          (stage ? '原价 ' + amount + ' 元，实付 ' + (amount - saved) + ' 元。' : '')
        : '每 ' +
          (buy + 1) +
          ' 片里有 1 片免费。可少付 ' +
          packs +
          ' 片，至少买 ' +
          paid +
          ' 片。' +
          (stage ? '实付 ' + paid + ' × ' + price + ' = ' + paid * price + ' 元。' : ''))
  const answer =
    id === 19 ? (stage ? price : amount) : id === 20 ? (stage ? amount - saved : saved) : stage ? paid * price : paid
  const label =
    id === 19 ? (stage ? '每片单价' : '总价') : id === 20 ? (stage ? '实付' : '节省') : stage ? '最少花费' : '至少买'
  const second =
    id === 19
      ? '数量、单价相乘得到总价。知道总价时，可以反过来除以数量。'
      : id === 20
        ? '每片都便宜了一点，整单的券只能用一次。实付等于原价减去所有优惠。'
        : '付钱的片数加上赠片数才是一组。先算能凑几整组，再看剩余。'
  return {
    title: '给我的' + name + '挂灯',
    prompt,
    why,
    hints: ['先把每格的层数加起来。每块都要配灯片，别只算屋顶。', second],
    mount(host) {
      host.innerHTML = `<div class="hr-supply"><div aria-label="建筑俯视图" class="hr-stack" style="grid-template-columns:repeat(${layers[0].length},1fr)">${layers
        .flat()
        .map((s) => `<b style="background:${plans[d.kind].tint}">${s.length}</b>`)
        .join(
          '',
        )}</div><div><b>${name} · 俯视图</b><small>第 ${Math.floor(d.at / 12) + 1} 排 · 第 ${(d.at % 12) + 1} 格起</small><small>每块积木配 ${per} 片</small></div></div>`
      const quantity = numberField(host, '共需灯片', '片')
      const result = numberField(host, label, id === 21 && !stage ? '片' : '元')
      return () => (quantity() !== count ? '先核对积木总块数，再算出所有灯片的数量。' : result() === answer || second)
    },
  }
}
