import type { GameState, Outcome } from './state'
import { tuning } from './tuning'

/**
 * Lets the world move on. Everything that depends on time belongs here, so that resting and playing through
 * the same stretch come to the same.
 */
export function passTime (state: GameState, seconds: number): GameState {
  return { ...state, time: state.time + seconds }
}

/** Sits down until the clock next shows the full hour asked for. */
export function rest (state: GameState, until: number): Outcome {
  if (!Number.isInteger(until) || until < 0 || until > 23) return { state, events: [] }
  const wanted = until / 24 * tuning.daySeconds
  const now = state.time % tuning.daySeconds
  // Asking for the hour it is means the one tomorrow.
  const wait = wanted > now ? wanted - now : wanted + tuning.daySeconds - now
  const rested = passTime({ ...state, player: { ...state.player, walking: false } }, wait)
  return { state: rested, events: [{ type: 'rested', until }] }
}
