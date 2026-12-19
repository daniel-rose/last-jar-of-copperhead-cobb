// Plays the game through the rules interface, the way a person at the screen would.
import { maps } from '../../src/maps'
import { act, advance, newGame, suggest, type GameEvent, type GameState, type Movement, type Suggestion } from '../../src/rules'

export const still: Movement = { x: 0, y: 0 }
const map = maps.county
/** Where a Run is worked from: the Clearing in front of the Still. */
const home = [620, 110] as const

/** A new game with the character already at the Still; the walk there from town is tested on its own. */
export function atStill (seed: number): GameState {
  const state = newGame({ seed })
  return { ...state, player: { ...state.player, x: home[0], y: home[1] } }
}

export interface Played { readonly state: GameState, readonly events: GameEvent[] }

export const offers = (type: Suggestion['type']) => (state: GameState): boolean => suggest(state)?.type === type

/** Waits, without touching anything, until the wanted situation or for ten minutes. */
export function waitFor (state: GameState, done: (state: GameState) => boolean): Played {
  const events: GameEvent[] = []
  for (let i = 0; i < 3000 && !done(state); i++) {
    const later = advance(state, still, 0.2)
    state = later.state
    events.push(...later.events)
  }
  if (!done(state)) throw new Error('waited in vain')
  return { state, events }
}

/** The movement that walks in a straight line towards a point. */
export function towards (state: GameState, [x, y]: readonly [number, number]): Movement {
  const dx = x - state.player.x
  const dy = y - state.player.y
  const length = Math.hypot(dx, dy)
  return length > 4 ? { x: dx / length, y: dy / length } : still
}

/** The nearest wood spot with a log on it, or home when there is none. */
function woodSpot (state: GameState): readonly [number, number] {
  const distance = ([x, y]: readonly [number, number]): number => Math.hypot(x - state.player.x, y - state.player.y)
  // The first four wood spots lie around the Still, with nothing in the way.
  const there = map.wood.slice(0, 4).filter((_, i) => state.woodRegrows[i] === 0).map(({ x, y }) => [x, y] as const)
  return there.sort((a, b) => distance(a) - distance(b))[0] ?? home
}

/**
 * A simulated player who looks at the screen every `react` seconds, more or less, and then does what the
 * big button says, unless told to `choose` otherwise. Told to fetch wood, they go until they carry two logs.
 * Between two looks they walk on. Stops when `done`, or when the Run is over.
 */
export function play (
  state: GameState,
  react: number,
  done: (state: GameState) => boolean = () => false,
  choose: (state: GameState) => Suggestion | null = suggest
): Played {
  const events: GameEvent[] = []
  const take = (outcome: { state: GameState, events: readonly GameEvent[] }): void => {
    state = outcome.state
    events.push(...outcome.events)
  }
  let goal: readonly [number, number] = home
  let look = 0
  let fetching = false
  // Varies the reaction time from look to look without unseeded chance.
  let glance = 1 + state.random % 1000
  for (let time = 0; time < 600 && !done(state) && state.run.phase !== 'diluting'; time += 0.1) {
    if ((look -= 0.1) <= 0) {
      glance = (glance * 48271) % 2147483647
      look = react * (0.6 + (glance % 800) / 1000)
      const todo = choose(state)
      if (todo) take(act(state, todo))
      fetching = todo?.type === 'fetchWood' || (fetching && state.carry < 2)
      goal = fetching ? woodSpot(state) : home
    }
    take(advance(state, towards(state, goal), 0.1))
  }
  return { state, events }
}

export const playRun = ({ seed, react }: { seed: number, react: number }): Played => play(atStill(seed), react)

/** Lets some time pass with nobody touching anything. */
export function idle (state: GameState, seconds: number): GameState {
  return advance(state, still, seconds).state
}
