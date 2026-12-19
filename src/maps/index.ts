// Map data shared by both layers: the rules use it for collision, the presentation draws it,
// and tools/art/generate.py paints the ground from it.
import woods from './woods.json'

type Point = readonly [x: number, y: number]
export type PropName = 'oak1' | 'oak2' | 'spruce1' | 'spruce2' | 'rock' | 'stump'

export interface AreaMap {
  readonly width: number
  readonly height: number
  readonly start: Point
  readonly creek: readonly Point[]
  readonly bushes: readonly Point[]
  /** The Still, placed by the middle of its foot. */
  readonly still: Point
  /** Where firewood is found. */
  readonly wood: readonly Point[]
  /** Solid things, placed by the middle of their foot. */
  readonly props: ReadonlyArray<readonly [name: PropName, x: number, y: number]>
}

export const maps = { woods: woods as unknown as AreaMap }
export type AreaName = keyof typeof maps
