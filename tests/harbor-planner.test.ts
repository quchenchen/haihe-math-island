import { test } from 'node:test'
import { deepStrictEqual as same, equal, ok } from 'node:assert/strict'
import {
  bounds,
  cells,
  construct,
  distance,
  fits,
  isOccupied,
  kinds,
  layout,
  recommend,
  services,
  challengesFor,
  validDistricts,
  type District,
  type Kind,
} from '../src/harbor/planner-model.ts'

const land = (): number[][] => Array.from({ length: 144 }, () => [])
const plan = (kind: Kind, at: number, turn = 0): District => ({ kind, at, turn })

test('7 张蓝图、四种朝向、144 个锚点的边界、东岸和真实积木逐格核对', () => {
  const grid = land()
  for (const kind of kinds) {
    const base = layout(kind, 0)
    for (let t = 0; t < 4; t++) {
      for (let at = 0; at < 144; at++) {
        const d = plan(kind, at, t),
          ds: District[] = []
        const w = t % 2 ? base.length : base[0].length
        const h = t % 2 ? base[0].length : base.length
        const legal =
          (at % 12) + w <= 12 && Math.floor(at / 12) + h <= 12 && (kind !== 'pier' || (at % 12) + w === 12)
        equal(construct(grid, ds, 1, 3, d), legal, JSON.stringify(d))
        if (!legal) continue
        equal(cells(d).length, w * h)
        equal(bounds(d).w, w)
        equal(bounds(d).h, h)
        ok(validDistricts(ds, grid))
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const i = at + x + y * 12
            ok(isOccupied(ds, i))
            ok(
              grid[i].length > 0 &&
                grid[i].length <= 7 &&
                grid[i].every((m) => Number.isInteger(m) && m >= 0 && m <= 9),
            )
          }
        ok(construct(grid, ds, 1, 3, undefined, ds[0]))
        equal(ds.length, 0)
        ok(grid.every((stack) => !stack.length))
      }
    }
  }
})

test('首建名额、独立验收和改建门槛不可绕开，手搭作品不被替换，搬家允许复用原住址', () => {
  const grid = land(),
    ds: District[] = []
  grid[6] = [0, 1, 2, 3, 4]
  ok(construct(grid, ds, 1, 0, plan('garden', 0)))
  const before = JSON.stringify([ds, grid])
  equal(construct(grid, ds, 1, 3, plan('store', 4)), false)
  equal(construct(grid, ds, 1, 0, plan('beacon', 0), ds[0]), false)
  equal(construct(grid, ds, 1, 2, plan('firework', 0), ds[0]), false)
  equal(construct(grid, ds, 1, 3, plan('store', 5), ds[0]), false)
  equal(construct(grid, ds, 1, 3, plan('store', 5), { ...ds[0] }), false)
  equal(JSON.stringify([ds, grid]), before)
  ok(construct(grid, ds, 1, 0, plan('garden', 1), ds[0]))
  same(grid[0], [])
  ok(construct(grid, ds, 1, 1, plan('beacon', 1), ds[0]))
  same(grid[2], [])
  ok(construct(grid, ds, 1, 3, plan('firework', 1), ds[0]))
  ok(construct(grid, ds, 1, 3, undefined, ds[0]))
  ok(construct(grid, ds, 1, 0, plan('cafe', 0)))
  same(grid[6], [0, 1, 2, 3, 4])
  const full = Array.from({ length: 144 }, () => [0])
  same(recommend('pier', full, []), [])
})

test('损坏的坐标、材质、类型、角度、数量和重叠不会通过存档检验', () => {
  const grid = land(),
    ds: District[] = []
  ok(construct(grid, ds, 1, 1, plan('beacon', 1)))
  equal(validDistricts(ds, grid, 0), false)
  for (const bad of [
    null,
    3,
    '',
    {},
    [null],
    [[]],
    [...ds, ...ds],
    [{ ...ds[0], kind: 'toString' }],
    [{ ...ds[0], turn: 4 }],
    [{ ...ds[0], turn: 1.5 }],
    [plan('beacon', 144)],
    [plan('beacon', -1)],
    [plan('beacon', NaN)],
    [plan('beacon', 2)],
  ])
    equal(validDistricts(bad, grid), false)
  equal(validDistricts(ds, []), false)
  grid[1][0] = 9
  equal(validDistricts(ds, grid), false)
  equal(construct(grid, ds, 1, 1, undefined, ds[0]), false)
  equal(grid[1][0], 9)
})

test('两种开局的推荐选址均能开通三条路线，拆除关键设施会连锁停运', () => {
  for (const order of [kinds, ['garden', 'inn', 'beacon', 'pier', 'store', 'cafe', 'firework'] as Kind[]]) {
    const grid = land(),
      ds: District[] = []
    for (const kind of order) {
      const d = recommend(kind, grid, ds)[0]
      equal(fits(d, grid), '')
      ok(construct(grid, ds, 7, 3, d))
    }
    same(services(ds).steps, [3, 3, 3])
    ok(
      construct(
        grid,
        ds,
        7,
        3,
        undefined,
        ds.find((d) => d.kind === 'store'),
      ),
    )
    same(services(ds).steps, [1, 3, 1])
    ok(
      construct(
        grid,
        ds,
        7,
        3,
        undefined,
        ds.find((d) => d.kind === 'beacon'),
      ),
    )
    same(services(ds).steps, [1, 2, 0])
  }
})

test('贴角不能卸货，灯光取最近格的横纵距离之和，不同灯塔不能拼出烟花节', () => {
  const pier = plan('pier', 9)
  const diagonal = plan('store', 31)
  equal(distance(pier, diagonal), 2)
  equal(services([pier, diagonal]).stocked.length, 0)
  const inn = plan('inn', 60),
    garden = plan('garden', 63, 1)
  const near = plan('beacon', 88),
    far = plan('beacon', 89)
  equal(distance(inn, near), 3)
  equal(distance(inn, far), 4)
  equal(services([inn, garden, near]).lit.length, 1)
  equal(services([inn, garden, far]).lit.length, 0)
  const ds = [pier, plan('store', 7), plan('cafe', 5), inn, garden, near, plan('beacon', 35), plan('firework', 86, 1)]
  same(services(ds).steps, [3, 3, 2])
  equal(services(ds).ready.length, 0)
})

test('南岸早市、一灯两店和紧凑灯会可用 8 栋同时完成，区外配套不能替代区内建筑', () => {
  const grid = land(),
    ds: District[] = []
  for (const d of [
    plan('pier', 105),
    plan('store', 115),
    plan('cafe', 129),
    plan('garden', 114, 1),
    plan('inn', 90),
    plan('beacon', 140),
    plan('firework', 131, 1),
    plan('inn', 112, 1),
  ]) {
    ok(construct(grid, ds, 8, 3, d))
  }
  same(challengesFor(ds).steps, [3, 3, 3])
  ok(construct(grid, ds, 8, 3, plan('inn', 0), ds[7]))
  same(challengesFor(ds).steps, [3, 1, 3])
  ok(construct(grid, ds, 8, 3, plan('firework', 137), ds[6]))
  same(services(ds).steps, [3, 3, 3])
  same(challengesFor(ds).steps, [3, 1, 2])
  ok(construct(grid, ds, 8, 3, plan('cafe', 5), ds[2]))
  same(challengesFor(ds).steps, [2, 1, 1])
})

test('备料亮灯随原楼搬迁，改建不能继承原灯，非法亮灯状态不会写入存档', () => {
  const grid = land(),
    ds: District[] = []
  ok(construct(grid, ds, 1, 0, plan('garden', 0)))
  ds[0].lit = true
  ok(validDistricts(ds, grid, 0))
  equal(validDistricts([{ ...ds[0], lit: 1 }], grid, 0), false)
  ok(construct(grid, ds, 1, 0, plan('garden', 2, 1), ds[0]))
  equal(ds[0].lit, true)
  ok(construct(grid, ds, 1, 0, plan('store', 3), ds[0]))
  equal(ds[0].lit, undefined)
})
