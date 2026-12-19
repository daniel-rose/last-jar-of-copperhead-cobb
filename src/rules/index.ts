// The only way into the rules layer. Everything else in this folder is internal.
import { maps, type AreaName, type Place, type Point } from '../maps'
import { bushToRummage, rummage } from './bushes'
import { startTime } from './calendar'
import { directionHome, routeBetween } from './paths'
import { areaOf, signInReach } from './places'
import type { Action, GameEvent, GameState, Movement, Outcome, Suggestion } from './state'
import { passTime, rest } from './time'
import { tuning } from './tuning'
import { walk } from './walking'

export type { AreaName, Place, PlaceKind, Point } from '../maps'
export { calendar, seasons, type Calendar, type Season } from './calendar'
export type { Action, Facing, Find, GameEvent, GameState, Movement, Outcome, Player, Suggestion } from './state'

/** The same seed followed by the same actions and movements always gives the same game. */
export function newGame ({ seed }: { seed: number }): GameState {
  const { x, y } = maps.county.start
  // Finding the way home takes a moment the first time; now is better than on the first step out of town.
  directionHome(maps.county, maps.county.start)
  return {
    random: seed >>> 0,
    time: startTime,
    map: 'county',
    player: { x, y, facing: 'down', walking: false },
    searchedBush: null,
    sign: null
  }
}

/** Applies something the player decided to do. An action that isn't possible now changes nothing. */
export function act (state: GameState, action: Action): Outcome {
  switch (action.type) {
    case 'rummage': return rummage(state)
    case 'rest': return rest(state, action.until)
  }
}

/** Lets time pass while the player holds the given movement. */
export function advance (state: GameState, movement: Movement, seconds: number): Outcome {
  const map = maps[state.map]
  const steps = Math.ceil(seconds / tuning.longestStep)
  let player = state.player
  for (let i = 0; i < steps; i++) player = walk(map, player, movement, seconds / steps)
  const sign = signInReach(map, player, state.sign)
  const events: GameEvent[] = sign && sign !== state.sign ? [{ type: 'sign', sign }] : []
  return { state: passTime({ ...state, player, sign }, seconds), events }
}

/** The one action worth offering right now, or null when there is nothing to do. Resting is never pushed on anyone. */
export function suggest (state: GameState): Suggestion | null {
  return bushToRummage(state) === null ? null : { type: 'rummage' }
}

/** The marked places of the map the game is on. */
export function places (state: GameState): readonly Place[] {
  return maps[state.map].places
}

/** The named stretch of land the character stands in. */
export function areaAt (state: GameState): AreaName {
  return areaOf(maps[state.map], state.player)
}

/** Points to walk to one after another to get to a goal on foot; none if it cannot be reached. */
export function route (state: GameState, goal: Point): Point[] {
  return routeBetween(maps[state.map], state.player, goal)
}

/** The direction back to town, or null while the character is in town anyway. */
export function wayHome (state: GameState): Movement | null {
  return areaAt(state) === 'town' ? null : directionHome(maps[state.map], state.player)
}
