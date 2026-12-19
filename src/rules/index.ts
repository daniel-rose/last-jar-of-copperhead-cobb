// The only way into the rules layer. Everything else in this folder is internal.
import { maps, type AreaName, type Place, type Point } from '../maps'
import { bottle } from './bottling'
import { bushToRummage, rummage } from './bushes'
import { startTime } from './calendar'
import { directionHome, routeBetween } from './paths'
import { areaOf, signInReach } from './places'
import { damp, feed, light, nearStill, newRun, pour, stop, tend } from './run'
import type { Action, Advice, GameEvent, GameState, Movement, Outcome, Suggestion } from './state'
import { passTime, rest } from './time'
import { tuning } from './tuning'
import { walk } from './walking'

export type { AreaName, Place, PlaceKind, Point } from '../maps'
export { previewBottling } from './bottling'
export { calendar, seasons, type Calendar, type Season } from './calendar'
export { filledJars } from './run'
export type { Action, Bottled, Facing, Find, GameEvent, GameState, Jar, Movement, Outcome, Player, Run, Stage, Suggestion } from './state'
/** The range in which the heat should be held, on the scale of the Run's temperature (0 to 100). */
export const heatZone: readonly [low: number, high: number] = tuning.zone

/** The same seed followed by the same actions and movements always gives the same game. */
export function newGame ({ seed }: { seed: number }): GameState {
  const { x, y } = maps.county.start
  // Finding the way home takes a moment the first time; now is better than on the first step out of town.
  directionHome(maps.county, maps.county.start)
  const { run, random } = newRun(seed >>> 0)
  return {
    random,
    time: startTime,
    map: 'county',
    player: { x, y, facing: 'down', walking: false },
    searchedBush: null,
    sign: null,
    pile: tuning.woodAtStart,
    carry: 0,
    woodRegrows: maps.county.wood.map(() => 0),
    run,
    stock: []
  }
}

/** Whether a suggestion only says where to go, and is nothing that can be done. */
export function isAdvice (suggestion: Action | Suggestion): suggestion is Advice {
  return suggestion.type === 'goToStill' || suggestion.type === 'fetchWood'
}

/** Applies something the player decided to do. An action that isn't possible now, or mere advice, changes nothing. */
export function act (state: GameState, action: Action | Suggestion): Outcome {
  if (isAdvice(action)) return { state, events: [] }
  switch (action.type) {
    case 'rummage': return rummage(state)
    case 'light': return light(state)
    case 'feed': return feed(state)
    case 'damp': return damp(state)
    case 'pour': return pour(state)
    case 'stop': return stop(state)
    case 'bottle': return bottle(state, action.water)
    case 'rest': return rest(state, action.until)
  }
}

/** Lets time pass while the player holds the given movement. */
export function advance (state: GameState, movement: Movement, seconds: number): Outcome {
  const map = maps[state.map]
  const steps = Math.ceil(seconds / tuning.longestStep)
  const events: GameEvent[] = []
  for (let i = 0; i < steps; i++) {
    const player = walk(map, state.player, movement, seconds / steps)
    const sign = signInReach(map, player, state.sign)
    if (sign && sign !== state.sign) events.push({ type: 'sign', sign })
    const passed = passTime({ ...state, player, sign }, seconds / steps)
    state = passed.state
    events.push(...passed.events)
  }
  return { state, events }
}

/** The one thing worth offering right now, or null when there is nothing to do. Resting is never pushed on anyone. */
export function suggest (state: GameState): Suggestion | null {
  const burning = state.run.phase === 'burning'
  if (nearStill(state)) {
    if (state.run.phase === 'cold' && state.pile > 0) return { type: 'light' }
    if (burning) {
      const todo = tend(state)
      return todo && { type: todo }
    }
  } else if (burning) {
    return { type: state.pile + state.carry < tuning.woodLow ? 'fetchWood' : 'goToStill' }
  }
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
