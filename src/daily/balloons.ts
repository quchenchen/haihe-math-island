import type { Scene } from 'three'
import { Bricks } from '../islands'
import { complete, routes, type DailyLog } from './route'

const berths = [
  [-8.4, 8.1, -18],
  [9.2, 8.8, -20],
  [-17.2, 12.6, -28],
  [19, 13.4, -29],
  [-24, 9, -13],
  [25, 9.5, -14],
  [-27, 14, -23],
  [30, 15, -25],
]

// All balloons float over the river. Only earned balloons allocate a mesh.
export function mailFleet(scene: Scene) {
  function launch(i: number) {
    const bricks = new Bricks(),
      add = bricks.add.bind(bricks)
    const color = Number.parseInt(routes[i].color.slice(1), 16)
    const straw = 0xfff3c6
    add(0, 0, 0, 0.98, 0.65, 0.92, 0xb56037)
    add(0, 0.47, 0, 1.1, 0.19, 1, 0xfcb441)
    for (const a of [-1, 1]) for (const b of [-1, 1]) add(a * 0.42, 0.6, b * 0.4, 0.07, 1.32, 0.07, 0x524747)
    add(0, 1.67, 0, 1.18, 0.25, 1.18, 0xffbd3a)
    // Stepped, striped envelope with a golden belt and a coloured top cap.
    for (const [level, side] of [1.55, 2.35, 3.05, 3.45, 3.45, 3.08, 2.12, 1.04].entries()) {
      const y = 1.91 + level * 0.46
      const paint = level === 2 ? 0xffc13e : color
      add(0, y, 0, side, 0.47, side * 0.63, paint)
      add(0, y, 0, side * 0.63, 0.47, side, paint)
      if (level > 0 && level !== 2 && level !== 7) {
        add(0, y, 0, side * 0.28, 0.47, side + 0.03, straw)
        add(0, y, 0, side + 0.03, 0.47, side * 0.28, straw)
      }
    }
    const mesh = bricks.bake(false)
    mesh.position.set(...(berths[i] as [number, number, number]))
    scene.add(mesh)
    return mesh
  }
  const fleet = new Map<number, ReturnType<typeof launch>>()
  return {
    sync(log?: DailyLog) {
      routes.forEach((_, i) => {
        const earned = !!log && complete(log, i)
        if (earned && !fleet.has(i)) fleet.set(i, launch(i))
        const balloon = fleet.get(i)
        if (balloon) balloon.visible = earned
      })
    },
    drift(time: number) {
      fleet.forEach((mesh, i) => {
        if (!mesh.visible) return
        const phase = time * 0.48 + i * 1.7
        mesh.position.y = berths[i][1] + Math.sin(phase) * 0.44
        mesh.position.x = berths[i][0] + Math.cos(phase * 0.61) * 0.48
        mesh.rotation.y = 0.24 + 0.1 * Math.cos(phase)
      })
    },
  }
}
