import { expect, test } from 'vitest'
import { maps } from '../../src/maps'
import { act, advance, newGame, route, suggest, type GameEvent, type GameState, type Suggestion } from '../../src/rules'
import { atStill, offers, play, still, towards, waitFor, type Played } from './player'

test('the Still can be walked to from town, where the button offers to light the fire', () => {
  let state = newGame({ seed: 1 })
  expect(suggest(state)).toBeNull()
  for (const point of route(state, { x: 620, y: 110 })) {
    for (let i = 0; i < 40 && Math.hypot(point.x - state.player.x, point.y - state.player.y) >= 2; i++) {
      state = advance(state, towards(state, [point.x, point.y]), 0.03).state
    }
  }
  expect(suggest(state)).toEqual({ type: 'light' })
  expect(state.run.phase).toBe('cold')
  expect(state.run.progress).toBe(0)

  const { state: lit, events } = act(state, { type: 'light' })
  expect(events).toEqual([{ type: 'lit' }])
  expect(lit.run.phase).toBe('burning')
  expect(lit.pile).toBe(state.pile - 1)
})

const burning = (seed = 1): GameState => act(atStill(seed), { type: 'light' }).state

/** An attentive player runs the Still until the button offers the wanted action. */
function playUntil (state: GameState, type: Suggestion['type']): Played {
  const played = play(state, 0.3, offers(type))
  expect(suggest(played.state)?.type).toBe(type)
  return played
}

/** At the point where the tails begin, with the Foreshots poured away. */
const atTails = (): Played => playUntil(act(playUntil(burning(), 'pour').state, { type: 'pour' }).state, 'stop')

test('a fire needs feeding, and a fire fed too much needs damping', () => {
  const hungry = waitFor(burning(), offers('feed')).state
  expect(act(hungry, { type: 'feed' }).events).toEqual([{ type: 'fed' }])

  let roaring = burning()
  for (let i = 0; i < 4; i++) roaring = act(roaring, { type: 'feed' }).state
  const hot = waitFor(roaring, offers('damp')).state
  const damped = act(hot, { type: 'damp' })
  expect(damped.events).toEqual([{ type: 'damped' }])
  expect(damped.state.run.fuel).toBeLessThan(hot.run.fuel)
  expect(damped.state.run.smoke).toBeLessThan(hot.run.smoke)
})

test('the end of the Foreshots is announced, and they are to be poured away', () => {
  const { state, events } = playUntil(burning(), 'pour')
  expect(events).toContainEqual({ type: 'foreshotsThrough' })
  expect(state.run.jar.foreshots).toBeGreaterThan(0.1)

  const poured = act(state, { type: 'pour' })
  expect(poured.events).toEqual([{ type: 'poured' }])
  expect(poured.state.run.jar).toEqual({ foreshots: 0, good: 0, tails: 0 })
  expect(poured.state.run.progress).toBe(state.run.progress)
})

test('the beginning of the tails is announced, and the Run is to be stopped', () => {
  const { state, events } = atTails()
  expect(events).toContainEqual({ type: 'tailsBegun' })

  const stopped = act(state, { type: 'stop' })
  expect(stopped.events).toEqual([{ type: 'stopped' }])
  expect(stopped.state.run.phase).toBe('diluting')
  expect(suggest(stopped.state)).toBeNull()
})

test('a Run left alone after the tails begin runs the pot empty and ends by itself', () => {
  const { state, events } = atTails()
  expect(events).not.toContainEqual({ type: 'potEmpty' })
  // Keeps the fire going, and never stops the Run.
  const keepBurning = (now: GameState): Suggestion | null =>
    now.run.temperature < 60 ? { type: now.pile > 0 ? 'feed' : 'fetchWood' } : null
  const { state: dry, events: rest } = play(state, 0.3, now => now.run.phase !== 'burning', keepBurning)
  expect(rest).toContainEqual({ type: 'potEmpty' })
  expect(dry.run).toMatchObject({ phase: 'diluting', progress: 1 })
})

/** Walks past the Still's eastern end and on, out of its reach. */
const walkAway = (state: GameState): GameState => advance(state, { x: 1, y: 0 }, 2).state

test('away from the Still the button says to go back, or to fetch wood when logs run out', () => {
  expect(suggest(walkAway(burning()))).toEqual({ type: 'goToStill' })

  let spent = burning()
  for (let i = 0; i < 40 && spent.pile > 1; i++) {
    spent = act(spent, { type: 'feed' }).state
    spent = waitFor(spent, state => state.run.fuel < 60).state
  }
  expect(spent.pile).toBe(1)
  expect(suggest(walkAway(spent))).toEqual({ type: 'fetchWood' })
})

test('nothing can be done at the Still from afar', () => {
  const away = walkAway(burning())
  for (const type of ['feed', 'damp', 'pour', 'stop'] as const) expect(act(away, { type })).toEqual({ state: away, events: [] })
})

test('logs are picked up in the forest, three at most, and stacked at the Still', () => {
  // The first wood spot lies south of the Still, just out of reach.
  const start = atStill(1)
  let state = start
  const events: GameEvent[] = []
  const walkTo = (x: number, y: number): void => {
    for (let i = 0; i < 100 && Math.hypot(x - state.player.x, y - state.player.y) > 5; i++) {
      const later = advance(state, towards(state, [x, y]), 0.05)
      state = later.state
      events.push(...later.events)
    }
  }
  walkTo(590, 160)
  expect(events).toEqual([{ type: 'woodPicked' }])
  expect(state.carry).toBe(1)
  walkTo(620, 110)
  expect(events).toEqual([{ type: 'woodPicked' }, { type: 'woodStacked' }])
  expect(state).toMatchObject({ pile: start.pile + 1, carry: 0 })
})

test('arms hold no more than three logs', () => {
  // Stands on one wood spot after another, all of them far from the Still.
  let state = atStill(1)
  for (const [x, y] of [[534, 100], [470, 190], [560, 270], [640, 236], [748, 200]] as const) {
    state = advance({ ...state, player: { ...state.player, x, y } }, still, 0.1).state
  }
  expect(state).toMatchObject({ carry: 3, pile: 8 })
})

test('wood has to be fetched: no log can be picked up from where the Still is worked', () => {
  const start = atStill(1)
  for (const { x, y } of maps.county.wood) {
    for (let dx = -11; dx <= 11; dx++) {
      for (let dy = -11; dy <= 11; dy++) {
        const there = { ...start, player: { ...start.player, x: x + dx, y: y + dy } }
        const types = advance(there, still, 0.01).events.map(event => event.type)
        expect(types, `at ${x + dx}, ${y + dy}`).not.toContain('woodStacked')
      }
    }
  }
})

test.each(maps.county.wood)('the wood at $x, $y can be reached on foot', spot => {
  expect(route(newGame({ seed: 1 }), spot).length).toBeGreaterThan(0)
})

test('resting with the fire lit burns it down, as playing the time through would', () => {
  const { state, events } = act(burning(), { type: 'rest', until: 12 })
  expect(state.run.fuel).toBe(0)
  expect(events.at(-1)).toEqual({ type: 'rested', until: 12 })
})
