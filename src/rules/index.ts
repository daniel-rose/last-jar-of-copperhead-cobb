// The only way into the rules layer. Everything else in this folder is internal.
import { maps } from '../maps'
import { bottle } from './bottling'
import { bushToRummage, rummage } from './bushes'
import { burn, damp, feed, light, nearStill, newRun, pour, stop, tend } from './run'
import type { Action, Advice, GameEvent, GameState, Movement, Outcome, Suggestion } from './state'
import { tuning } from './tuning'
import { walk } from './walking'
import { gatherWood } from './wood'

export { previewBottling } from './bottling'
export { filledJars } from './run'
/** The range in which the heat should be held, on the scale of the Run's temperature (0 to 100). */
export const heatZone: readonly [low: number, high: number] = tuning.zone
export type { Action, Bottled, Facing, Find, GameEvent, GameState, Jar, Movement, Outcome, Player, Run, Stage, Suggestion } from './state'

/** The same seed followed by the same actions and movements always gives the same game. */
export function newGame ({ seed }: { seed: number }): GameState {
  const [x, y] = maps.woods.start
  const { run, random } = newRun(seed >>> 0)
  return {
    random,
    area: 'woods',
    player: { x, y, facing: 'down', walking: false },
    searchedBush: null,
    pile: tuning.woodAtStart,
    carry: 0,
    woodRegrows: maps.woods.wood.map(() => 0),
    run,
    stock: []
  }
}

const actions = { rummage, light, feed, damp, pour, stop }

/** Whether a suggestion only says where to go, and is nothing that can be done. */
export function isAdvice (suggestion: Action | Suggestion): suggestion is Advice {
  return suggestion.type === 'goToStill' || suggestion.type === 'fetchWood'
}

/** Applies something the player decided to do. An action that isn't possible now, or mere advice, changes nothing. */
export function act (state: GameState, action: Action | Suggestion): Outcome {
  if (isAdvice(action)) return { state, events: [] }
  if (action.type === 'bottle') return bottle(state, action.water)
  return actions[action.type](state)
}

/** Lets time pass while the player holds the given movement. */
export function advance (state: GameState, movement: Movement, seconds: number): Outcome {
  const map = maps[state.area]
  const steps = Math.ceil(seconds / tuning.longestStep)
  const events: GameEvent[] = []
  for (let i = 0; i < steps; i++) {
    const step = seconds / steps
    const walked = { ...state, player: walk(map, state.player, movement, step) }
    const gathered = gatherWood(walked, step)
    const burnt = burn(gathered.state.run, step)
    state = { ...gathered.state, run: burnt.run }
    events.push(...gathered.events, ...burnt.events)
  }
  return { state, events }
}

/** The one thing worth offering right now, or null when there is nothing to do. */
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
