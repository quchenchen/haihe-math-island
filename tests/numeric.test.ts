import { test } from 'node:test'
import { deepEqual, equal, match, ok } from 'node:assert/strict'
import { bank, bankGroups, readAmount, roundingBand } from '../src/jobs/bank.ts'
import { bestProducts, cargo, cargoGroups, pairAt, splitProduct, trailingZeros } from '../src/jobs/cargo.ts'

test('银行和货栈各五组，每组有三种不同任务，种子可复现且变式可用', () => {
  const titles = new Set<string>()
  for (const [make, groups] of [
    [bank, bankGroups],
    [cargo, cargoGroups],
  ] as const) {
    equal(groups.length, 5)
    for (let group = 0; group < groups.length; group++) {
      for (let stage = 0; stage < 3; stage++) {
        const variants = new Set<string>()
        let previous = ''
        for (let seed = 1; seed <= 25; seed++) {
          const job = make(group, stage, seed)
          equal(job.why, make(group, stage, seed).why)
          equal(typeof job.mount, 'function')
          titles.add(job.title)
          ok(job.why !== previous, job.title + '连续两题重复')
          previous = job.why
          variants.add(job.why)
          equal(new Set(job.hints).size, 2)
          for (const line of [job.title, job.prompt, ...job.hints, job.why]) {
            ok(line.trim().length > 0)
            ok(!/undefined|NaN|null|Infinity/.test(line), line)
          }
        }
        ok(variants.size > 1, groups[group] + '需要换数变式')
      }
    }
  }
  equal(titles.size, 30)
})

test('含零读写同时覆盖节内、跨级和整级空缺，数字中间的 0 不漏写', () => {
  const cases = [
    [0, '零'],
    [10, '十'],
    [15, '十五'],
    [101, '一百零一'],
    [30040080, '三千零四万零八十'],
    [304008020, '三亿零四百万八千零二十'],
    [3000400802, '三十亿零四十万零八百零二'],
    [100000003, '一亿零三'],
    [100100000, '一亿零一十万'],
    [10000000000, '一百亿'],
  ] as const
  for (const [n, words] of cases) equal(readAmount(n), words)
  match(bank(0, 0, 1).why, /3004 0080/)
})

test('四舍五入边界含下界和上界，左右邻数恰好分入相邻货舱', () => {
  deepEqual(roundingBand(70000, 10000), [65000, 74999])
  for (const step of [10000, 100000000]) {
    for (let k = 1; k <= 100; k++) {
      const [low, high] = roundingBand(k * step, step)
      equal(high - low + 1, step)
      deepEqual(
        [low - 1, low, high, high + 1].map((n) => Math.round(n / step)),
        [k - 1, k, k, k + 1],
      )
    }
  }
  match(bank(4, 0, 1).why, /65000.*74999/)
  match(bank(4, 2, 1).why, /650000000.*749999999/)
})

test('竖式按几十和几拆分，进位和末尾连续的零均要算入', () => {
  deepEqual(splitProduct(126, 24), { ones: 504, tens: 2520, product: 3024 })
  deepEqual(splitProduct(115, 24), { ones: 460, tens: 2300, product: 2760 })
  for (const x of [100, 105, 126, 205, 250, 550, 999]) {
    for (let y = 10; y < 100; y++) {
      const { ones, tens, product } = splitProduct(x, y)
      equal(ones + tens, x * y)
      equal(product, x * y)
      equal(tens % 10, 0)
      equal(tens / 10, x * Math.floor(y / 10))
    }
  }
  equal(trailingZeros(205 * 40), 2)
  equal(trailingZeros(250 * 40), 4)
  equal(trailingZeros(304 * 11), 0)
})

test('五张牌可组成 72 个合法式子。两种最大积均被保留，任何首位为 0 的式子都拒绝', () => {
  equal(pairAt([0, 2, 3, 4, 5]), null)
  equal(pairAt([2, 3, 4, 0, 5]), null)
  equal(pairAt([1, 2, 3]), null)
  const result = bestProducts([0, 2, 3, 4, 5])
  equal(result.count, 72)
  equal(result.max, 22360)
  deepEqual(result.pairs, [
    [430, 52],
    [520, 43],
  ])
  match(cargo(4, 0, 1).why, /430 × 52.*520 × 43.*22360/)
})

test('换数字后独立枚举所有三位数和两位数，复核并列冠军与无零迁移题', () => {
  const sets = [
    [0, 1, 3, 6, 8],
    [0, 2, 5, 7, 9],
    [0, 3, 4, 5, 8],
    [1, 2, 4, 7, 8],
    [1, 3, 5, 6, 9],
    [1, 4, 5, 7, 9],
    [2, 3, 4, 6, 7],
  ]
  for (const digits of sets) {
    const { max, pairs, count } = bestProducts(digits)
    const legal: number[][] = []
    for (let x = 100; x < 1000; x++) {
      if (![...String(x)].every((d) => digits.includes(Number(d)))) continue
      for (let y = 10; y < 100; y++)
        if ([...String(x), ...String(y)].sort().join('') === digits.join('')) legal.push([x, y])
    }
    const best = Math.max(...legal.map(([x, y]) => x * y))
    equal(legal.length, count)
    equal(max, best)
    deepEqual(
      pairs,
      legal.filter(([x, y]) => x * y === best),
    )
    if (digits.includes(0)) {
      equal(pairs.length, 2)
      equal(pairs[0][0], pairs[1][1] * 10)
      equal(pairs[1][0], pairs[0][1] * 10)
    } else equal(count, 120)
  }
})
