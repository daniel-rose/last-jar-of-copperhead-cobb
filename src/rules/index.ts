// The only way into the rules layer. Everything else in this folder is internal.
import { maps } from '../maps'
import { bushToRummage, rummage } from './bushes'
import type { Action, GameState, Movement, Outcome } from './state'
import { tuning } from './tuning'
import { walk } from './walking'

export type { Action, Facing, Find, GameEvent, GameState, Movement, Outcome, Player } from './state'

/** The same seed followed by the same actions and movements always gives the same game. */
export function newGame ({ seed }: { seed: number }): GameState {
  const [x, y] = maps.woods.start
  return {
    random: seed >>> 0,
    area: 'woods',
    player: { x, y, facing: 'down', walking: false },
    searchedBush: null
  }
}

/** Applies something the player decided to do. An action that isn't possible now changes nothing. */
export function act (state: GameState, action: Action): Outcome {
  switch (action.type) {
    case 'rummage': return rummage(state)
  }
}

/** Lets time pass while the player holds the given movement. */
export function advance (state: GameState, movement: Movement, seconds: number): Outcome {
  const map = maps[state.area]
  const steps = Math.ceil(seconds / tuning.longestStep)
  let player = state.player
  for (let i = 0; i < steps; i++) player = walk(map, player, movement, seconds / steps)
  return { state: { ...state, player }, events: [] }
}

/** The one action worth offering right now, or null when there is nothing to do. */
export function suggest (state: GameState): Action | null {
  return bushToRummage(state) === null ? null : { type: 'rummage' }
}
