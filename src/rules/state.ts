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
  /** Logs stacked beside the Still. */
  readonly pile: number
  /** Logs in the character's arms. */
  readonly carry: number
  /** For every wood spot of the map, the seconds until there is a log to pick up again. */
  readonly woodRegrows: readonly number[]
  readonly run: Run
  /** The Moonshine the player owns, one entry per Run. */
  readonly stock: readonly Bottled[]
}

/** The jars filled from one Run, and their quality from 0 to 100. */
export interface Bottled {
  readonly jars: number
  readonly quality: number
}

/** What has collected in the jars, as shares of the Mash. */
export interface Jar {
  readonly foreshots: number
  readonly good: number
  readonly tails: number
}

export type Stage = keyof Jar

export interface Run {
  /** Cold until the fire is lit; diluting once the Run is over; spent when the Mash has become jars. */
  readonly phase: 'cold' | 'burning' | 'diluting' | 'spent'
  readonly temperature: number
  /** How much is burning under the Still. */
  readonly fuel: number
  /** Extra smoke from a log just thrown on. */
  readonly freshSmoke: number
  /** From 0, none, to 1. */
  readonly smoke: number
  /** The share of the Mash that has run through the Still, from 0 to 1. */
  readonly progress: number
  /** At which progress the Foreshots end and the tails begin; a little different every Run. */
  readonly cuts: readonly [foreshotsEnd: number, tailsBegin: number]
  readonly jar: Jar
  readonly steadySeconds: number
  readonly flowingSeconds: number
  readonly scorch: number
}

/** Something the player decides to do. */
export type Action =
  | { readonly type: 'rummage' | 'light' | 'feed' | 'damp' | 'pour' | 'stop' }
  /** Adds water, as a share of what ran out of the Still (0 to 1), and fills the jars. */
  | { readonly type: 'bottle', readonly water: number }
  /** Pass the time until the clock next shows this hour, 0 to 23. */
  | { readonly type: 'rest', readonly until: number }

/** What the player is offered: an action, or advice on where to go. Resting is never offered. */
export type Suggestion = Exclude<Action, { type: 'bottle' | 'rest' }> | Advice
export interface Advice { readonly type: 'goToStill' | 'fetchWood' }

export type Find = 'nothing' | 'boot' | 'hat' | 'squirrel'

/** Something that happened, for the presentation to turn into text, sound and animation. */
export type GameEvent =
  | { readonly type: 'rummaged', readonly found: Find }
  | { readonly type: 'sign', readonly sign: string }
  | { readonly type: 'rested', readonly until: number }
  | { readonly type: 'bottled' } & Bottled
  | { readonly type: 'lit' | 'fed' | 'damped' | 'poured' | 'stopped' | 'potEmpty' | 'foreshotsThrough' | 'tailsBegun' | 'woodPicked' | 'woodStacked' }

/** What every change returns: the new state and what happened on the way there. */
export interface Outcome {
  readonly state: GameState
  readonly events: readonly GameEvent[]
}
