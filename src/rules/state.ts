import type { MapName } from '../maps'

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
  /** Seconds of play time since midnight before the first day of the first spring. */
  readonly time: number
  readonly map: MapName
  readonly player: Player
  /** The bush searched last, by its index on the map. It has nothing more to give for now. */
  readonly searchedBush: number | null
  /** The signpost the character stands at, if any. */
  readonly sign: string | null
}

/** An action worth offering on the big button. */
export type Suggestion = Extract<Action, { type: 'rummage' }>

/** Something the player decides to do. */
export type Action =
  | { readonly type: 'rummage' }
  /** Pass the time until the clock next shows this hour, 0 to 23. */
  | { readonly type: 'rest', readonly until: number }

export type Find = 'nothing' | 'boot' | 'hat' | 'squirrel'

/** Something that happened, for the presentation to turn into text, sound and animation. */
export type GameEvent =
  | { readonly type: 'rummaged', readonly found: Find }
  | { readonly type: 'sign', readonly sign: string }
  | { readonly type: 'rested', readonly until: number }

/** What every change returns: the new state and what happened on the way there. */
export interface Outcome {
  readonly state: GameState
  readonly events: readonly GameEvent[]
}
