import { maps } from '../maps'
import { draw } from './random'
import type { Find, GameState, Outcome } from './state'
import { tuning } from './tuning'

const finds: readonly Find[] = ['nothing', 'boot', 'hat', 'squirrel']

/** Index of the bush that is in reach and worth searching, or null. */
export function bushToRummage ({ map, player, searchedBush }: GameState): number | null {
  const index = maps[map].bushes.findIndex(({ x, y }) =>
    (player.x - x) ** 2 + (player.y - y) ** 2 < tuning.bushReach ** 2)
  return index < 0 || index === searchedBush ? null : index
}

export function rummage (state: GameState): Outcome {
  const bush = bushToRummage(state)
  if (bush === null) return { state, events: [] }
  const { value, random } = draw(state.random)
  return {
    state: { ...state, random, searchedBush: bush },
    events: [{ type: 'rummaged', found: finds[Math.floor(value * finds.length)]! }]
  }
}
