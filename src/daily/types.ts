import type { Job } from '../jobs/types.ts'

export type Puzzle = Job & {
  strategy: string
  steps: string[]
  alternate: string
}

/** 0 is the paper, 1 and 2 are transfer problems. */
export type Maker = (v: number) => Puzzle
