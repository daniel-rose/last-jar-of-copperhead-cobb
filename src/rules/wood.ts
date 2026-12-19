import { maps } from '../maps'
import { nearStill } from './run'
import type { GameEvent, GameState } from './state'
import { tuning } from './tuning'

/** Picks up logs the character walks over, and stacks them on arrival at the Still. */
export function gatherWood (state: GameState, seconds: number): { state: GameState, events: GameEvent[] } {
  const events: GameEvent[] = []
  let { carry, pile } = state
  const woodRegrows = maps[state.map].wood.map(({ x, y }, i) => {
    const wait = Math.max(0, state.woodRegrows[i]! - seconds)
    const reached = (state.player.x - x) ** 2 + (state.player.y - y) ** 2 < tuning.woodReach ** 2
    if (wait > 0 || !reached || carry >= tuning.woodCarry) return wait
    carry++
    events.push({ type: 'woodPicked' })
    return tuning.woodRegrows
  })
  if (carry && nearStill(state)) {
    pile += carry
    carry = 0
    events.push({ type: 'woodStacked' })
  }
  return { state: { ...state, carry, pile, woodRegrows }, events }
}
