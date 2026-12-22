import { numbers } from './numbers.ts'
import { geometry } from './geometry.ts'
import { story } from './story.ts'
import type { Maker } from './types.ts'

export const makers: Record<string, Maker> = { ...numbers, ...geometry, ...story }
