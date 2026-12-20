import { bankMethods, cargoMethods } from './numbers.ts'
import { lightMethods, farmMethods } from './geometry.ts'
import { shopMethods, portMethods } from './life.ts'
import { chartMethods, ferryMethods, sideMethods, activityMethods } from './island.ts'
import { schedules } from '../dispatch.ts'

// This order follows the same group/stage numbers as the save file. The other
// activities have no main-quest mark and must never add an entry to its review list.
export const stations = [bankMethods, lightMethods, cargoMethods, shopMethods, farmMethods, portMethods]
export const tasks = [...stations.flat(), ...sideMethods]
// The later cards use the specific traps in those charts (tied afternoons,
// decreases and one tall bar). Keep the simpler strategy for other datasets.
export const charts = schedules.map((q, i) => {
  if (q.kind === 'rise' && i === 3) return chartMethods.sameTop
  if (q.kind === 'rise' && i === 4) return chartMethods.direction
  if (q.kind === 'sum' && i === 5) return chartMethods.combinedBars
  return chartMethods[q.kind]
})
export const activities = [
  { label: '背包合成', card: activityMethods.bag },
  { label: '海边工地', card: activityMethods.yard },
  { label: '星环追逐赛', card: activityMethods.race },
  { label: '我的船屋', card: activityMethods.house },
]
export const book = [...tasks, ...ferryMethods, ...charts, ...activities.map((a) => a.card)]
