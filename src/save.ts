import { validProgress, type Progress } from './progress.ts'
import { inspect, TRIPS, type Triple } from './game.ts'

export type Save = {
  adventure?: Progress
  current: number
  plans: Triple[]
  completed: boolean[]
  helped: boolean[]
  independent: boolean[]
  sound: boolean
  blocks: number[][]
  selected: number
}

export const key = 'haihe-island.save.v1'
const side = 7
const maxHeight = 5

export function fresh(): Save {
  const blocks = Array.from({ length: side * side }, (): number[] => [])
  // White walls, orange roof ridge and a doorway facing the near bank (+z).
  for (let z = 2; z <= 4; z++) {
    for (let x = 2; x <= 4; x++) {
      if (z === 4 && x === 3) continue
      blocks[z * side + x] = x === 3 ? [0, 0, 1, 1] : [0, 0, 1]
    }
  }
  return {
    current: 0,
    plans: TRIPS.map(() => [0, 0, 0]),
    completed: TRIPS.map(() => false),
    helped: TRIPS.map(() => false),
    independent: TRIPS.map(() => false),
    sound: true,
    blocks,
    selected: -1,
  }
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function flags(value: unknown): value is boolean[] {
  return Array.isArray(value) && value.length === TRIPS.length && value.every((flag) => typeof flag === 'boolean')
}

function isSave(value: unknown): value is Save {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Partial<Save>
  if (data.adventure !== undefined && !validProgress(data.adventure)) return false
  const { current, selected, sound, completed, helped, independent, plans, blocks } = data
  if (!integer(current, 0, TRIPS.length - 1) || !integer(selected, -1, 2)) return false
  if (typeof sound !== 'boolean' || !flags(completed) || !flags(helped) || !flags(independent)) return false
  // A child can replay a completed trip with an unfinished plan.
  if (independent.some((won, i) => won && !completed[i])) return false
  if (!Array.isArray(plans) || plans.length !== TRIPS.length) return false
  if (!plans.every((plan, i) => Array.isArray(plan) && plan.length === 3 && inspect(TRIPS[i], plan).valid))
    return false
  return (
    Array.isArray(blocks) &&
    blocks.length === side * side &&
    blocks.every(
      (column) => Array.isArray(column) && column.length <= maxHeight && column.every((id) => integer(id, 0, 9)),
    )
  )
}

export function parseSave(json: string): Save | null {
  try {
    const data: unknown = JSON.parse(json)
    if (!isSave(data)) return null
    // Discard unknown fields rather than storing them in later backups.
    const { current, plans, completed, helped, independent, sound, blocks, selected } = data
    return {
      current,
      plans,
      completed,
      helped,
      independent,
      sound,
      blocks,
      selected,
      ...(data.adventure ? { adventure: data.adventure } : {}),
    }
  } catch {
    return null
  }
}

export function load(): Save {
  try {
    const raw = localStorage.getItem(key)
    if (raw !== null) return parseSave(raw) ?? fresh()
  } catch {
    // Some browsers deny access to localStorage, even on a read.
  }
  return fresh()
}

export function save(data: Save): boolean {
  try {
    // Check the serialized form before replacing the last good save.
    const json = JSON.stringify(data)
    if (!parseSave(json)) return false
    localStorage.setItem(key, json)
    return true
  } catch {
    return false
  }
}
