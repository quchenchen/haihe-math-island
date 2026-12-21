import * as T from 'three'
import type { Progress } from '../progress.ts'
import { pennants } from './learning.ts'
import { cells, services } from './planner-model.ts'

// These decorations never become editable blocks. They sit above the tallest real stack.
export function makeQuay(scene: T.Scene) {
  const box = new T.BoxGeometry(),
    paint = new T.MeshBasicMaterial()
  const signs = new T.InstancedMesh(box, paint, 144 * 52 + 7 * 6)
  const sparks = new T.InstancedMesh(box, paint, 54)
  sparks.frustumCulled = false
  sparks.visible = signs.visible = false
  scene.add(signs, sparks)
  const m = new T.Matrix4(),
    color = new T.Color()
  const palette = [0xff6660, 0xffef65, 0x4affdf]
  for (let i = 0; i < 54; i++) sparks.setColorAt(i, color.set(palette[Math.floor(i / 18)]))
  let stamp = '',
    flags: number[] = []
  let lamps: { x: number; z: number }[] = []
  let fire: { x: number; z: number } | undefined
  function sync(h: Progress['harbor']) {
    const next = pennants(h?.log),
      ds = h?.districts ?? []
    const signature = next.join('') + JSON.stringify(ds)
    if (stamp === signature) return
    stamp = signature
    flags = next
    const rocket = services(ds).rockets[0]
    fire = rocket ? { x: 28.5 + (rocket.at % 12), z: -0.5 + Math.floor(rocket.at / 12) } : undefined
    let n = 0
    function part(x: number, y: number, z: number, w: number, height: number, depth: number, c: number) {
      m.makeScale(w, height, depth)
      m.setPosition(x, y, z)
      signs.setMatrixAt(n, m)
      signs.setColorAt(n++, color.set(c))
    }
    flags.forEach((f, i) => {
      if (!f) return
      const z = -0.8 + i * 1.8
      part(27, 1.76, z, 0.084, 3.52, 0.084, 0x784122)
      part(27, 3.6, z, 0.18, 0.18, 0.18, 0xffc740)
      part(27.43, 3.04, z, 0.86, 0.64, 0.09, f === 2 ? 0xffac17 : 0x2586e7)
      part(27.43, 3.04, z, 0.26, 0.26, 0.12, f === 2 ? 0xfffc91 : 0xecffff)
      part(27, 0.1, z, 0.42, 0.2, 0.42, 0x945421)
    })
    lamps = []
    for (const d of ds) {
      const stacks = cells(d)
      const tile = (i: number) => ({ x: 28.5 + (i % 12), z: -0.5 + Math.floor(i / 12) })
      for (const stack of stacks) {
        const { x, z } = tile(stack.i),
          h = stack.blocks.length + 0.055
        if (d.kind === 'pier') {
          // Deck planks and capped bollards follow the rotated stacks.
          if (stack.blocks.length === 3) {
            part(x, h + 0.05, z, 0.9, 0.1, 0.9, 0xffedab)
            part(x, h + 0.15, z, 0.36, 0.13, 0.36, 0x6c3928)
          } else
            for (let k = -2; k <= 2; k++)
              part(x, h + 0.012, z + k * 0.19, 0.96, 0.028, 0.165, k % 2 ? 0xe89d55 : 0xcb7d3e)
        } else if (d.kind === 'beacon') {
          part(x, h - 0.88, z, 1.55, 0.17, 1.55, 0x203b59)
          part(x, h - 0.42, z, 1.04, 0.82, 1.04, 0xfff4a1)
          for (const u of [-1, 1])
            for (const v of [-1, 1]) part(x + u * 0.49, h - 0.46, z + v * 0.49, 0.1, 0.88, 0.1, 0x283c50)
          part(x, h + 0.045, z, 1.37, 0.16, 1.37, 0xd34530)
          part(x, h + 0.18, z, 1, 0.13, 1, 0xff6a3b)
          for (const u of [-1, 1]) {
            part(x + u * 0.496, h - 2.65, z, 0.035, 0.49, 0.28, 0x345c6f)
            part(x, h - 2.65, z + u * 0.496, 0.28, 0.49, 0.035, 0x345c6f)
          }
        } else if (d.kind === 'garden') {
          for (const u of [-1, 1])
            for (const v of [-1, 1]) {
              part(x + 0.23 * u, h + 0.1, z + 0.26 * v, 0.08, 0.24, 0.08, 0x3b8f52)
              part(x + 0.23 * u, h + 0.27, z + 0.26 * v, 0.3, 0.2, 0.27, u * v === 1 ? 0xffb74b : 0xffead3)
            }
        } else if (d.kind === 'firework') {
          part(x, h + 0.03, z, 1.02, 0.1, 1.02, 0x3c2b6b)
          for (const k of [-1, 1]) {
            part(x + 0.21 * k, h + 0.23, z, 0.26, 0.35, 0.26, 0xf2606d)
            part(x + 0.21 * k, h + 0.45, z, 0.31, 0.1, 0.31, 0xffcb3b)
          }
        } else {
          const inn = d.kind === 'inn',
            shop = d.kind === 'cafe',
            trim = shop ? 0xe84226 : inn ? 0x118271 : 0xad531f
          part(x, h + 0.015, z, 1.01, 0.065, 1.01, trim)
          for (const k of [-1, 0, 1])
            part(x + k * 0.31, h + 0.061, z, 0.08, 0.036, 1, shop ? 0xff9663 : inn ? 0x66cfac : 0xf9be65)
          // Narrow frames, lit panes and striped awnings stay within the footprint.
          for (const [dx, dz] of [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1],
          ]) {
            if (stacks.some((s) => tile(s.i).x === x + dx && tile(s.i).z === z + dz)) continue
            const face = (y: number, width: number, height: number, depth: number, tone: number) => {
              part(x + dx * depth, y, z + dz * depth, dx ? 0.052 : width, height, dz ? 0.052 : width, tone)
            }
            face(1.51, 0.8, 0.86, 0.484, 0x633d30)
            face(1.51, 0.64, 0.68, 0.498, shop ? 0xffdf99 : 0x93ddee)
            face(1.51, 0.07, 0.74, 0.51, 0xfdf1d0)
            face(1.51, 0.7, 0.064, 0.511, 0xfdf1d0)
            face(h - 0.95, 0.98, 0.13, 0.526, trim)
            if (inn) {
              face(2.69, 0.71, 0.48, 0.49, 0x23566b)
              face(2.69, 0.52, 0.34, 0.51, 0xffed9f)
            }
            if (shop)
              for (let i = -2; i <= 2; i++) {
                part(
                  x + dx * 0.564 + dz * i * 0.188,
                  2.01,
                  z + dz * 0.564 + dx * i * 0.188,
                  dx ? 0.22 : 0.188,
                  0.2,
                  dz ? 0.22 : 0.188,
                  i % 2 ? 0xfff0ce : 0xe93e2e,
                )
              }
          }
        }
      }
      if (!d.lit) continue
      const top = stacks.reduce((a, b) => (a.blocks.length >= b.blocks.length ? a : b))
      const x = 28.5 + (top.i % 12),
        z = -0.5 + Math.floor(top.i / 12),
        y = top.blocks.length + 0.05
      lamps.push({ x, z })
      part(x, y + 0.13, z, 0.16, 0.26, 0.16, 0x62422c)
      part(x, y + 0.3, z, 0.6, 0.1, 0.6, 0xef5b28)
      part(x, y + 0.58, z, 0.49, 0.48, 0.49, 0xfff07b)
      part(x, y + 0.86, z, 0.6, 0.1, 0.6, 0xdb4420)
      part(x, y + 0.98, z, 0.2, 0.16, 0.2, 0xf59b1e)
    }
    signs.count = n
    signs.visible = !!n
    signs.instanceMatrix.needsUpdate = true
    if (signs.instanceColor) signs.instanceColor.needsUpdate = true
    if (n) signs.computeBoundingSphere()
  }
  function animate(time: number) {
    sparks.visible = !!fire
    if (!fire) return
    for (let i = 0; i < 54; i++) {
      const group = Math.floor(i / 18),
        t = (time * 0.42 + group / 3) % 1,
        a = (i * Math.PI) / 9
      const scale = 0.185 * (1 - t),
        r = 2.8 * t * (2 - t)
      m.makeScale(scale, scale, scale)
      m.setPosition(
        fire.x - 2 + group * 1.6 + r * Math.cos(a),
        8 + group * 0.65 + r * Math.sin(a) - t * t * 3,
        fire.z + Math.cos(a * 3) * r * 0.23,
      )
      sparks.setMatrixAt(i, m)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
  function flat(rect: (x: number, z: number, w: number, h: number, color: string) => void) {
    flags.forEach((f, i) => {
      if (f) rect(26.8, -1 + i * 1.8, 1, 0.6, f === 2 ? '#ffba13' : '#1289db')
    })
    for (const { x, z } of lamps) {
      rect(x - 0.29, z - 0.29, 0.58, 0.58, '#c23e25')
      rect(x - 0.2, z - 0.2, 0.4, 0.4, '#ffef75')
    }
    if (fire)
      for (let i = 0; i < 8; i++)
        rect(
          fire.x + Math.cos((i * Math.PI) / 4) * 1.2,
          fire.z + Math.sin((i * Math.PI) / 4) * 1.2,
          0.32,
          0.32,
          '#ffde48',
        )
  }
  return { sync, flat, animate }
}
