import type { AreaName } from '../maps'

/** Direction to walk in. Length 1 is full speed, shorter is slower, longer counts as 1. */
export interface Movement { readonly x: number; readonly y: number }

export type Facing = 'up' | 'down' | 'left' | 'right'

export interface Player {
  /** Where the feet stand, in map pixels. */
  readonly x: number
  readonly y: number
  readonly facing: Facing
  readonly walking: boolean
}

/** The whole game. Plain data only, so it can be written to JSON and back. */
export interface GameState {
  /** Where chance stands. It starts as the seed and moves on with every draw. */
  readonly random: number
  readonly area: AreaName
  readonly player: Player
  /** The bush searched last, by its index on the map. It has nothing more to give for now. */
  readonly searchedBush: number | null
}

/** Something the player decides to do. */
export interface Action { readonly type: 'rummage' }

export type Find = 'nothing' | 'boot' | 'hat' | 'squirrel'

/** Something that happened, for the presentation to turn into text, sound and animation. */
export interface GameEvent { readonly type: 'rummaged'; readonly found: Find }

/** What every change returns: the new state and what happened on the way there. */
export interface Outcome {
  readonly state: GameState
  readonly events: readonly GameEvent[]
}
