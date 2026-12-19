import { expect, test } from 'vitest'
import { act, advance, newGame, suggest, type GameState, type Movement } from '../../src/rules'

const east = { x: 1, y: 0 }
const rummage = { type: 'rummage' } as const

/** Walks until there is something to do. */
function walkToBush (state: GameState, direction: Movement): GameState {
  for (let i = 0; i < 1000 && !suggest(state); i++) state = advance(state, direction, 0.05).state
  return state
}

/** A bush grows a short walk east of the start. */
const atBush = (seed = 1): GameState => walkToBush(newGame({ seed }), east)

test('there is nothing to do in the open, and a bush nearby is worth a rummage', () => {
  expect(suggest(newGame({ seed: 1 }))).toBeNull()
  expect(suggest(atBush())).toEqual(rummage)
})

test('rummaging in a bush reports what was found', () => {
  const { events } = act(atBush(), rummage)
  expect(events).toEqual([{ type: 'rummaged', found: expect.stringMatching(/^(nothing|boot|hat|squirrel)$/) }])
})

test('rummaging away from any bush does nothing', () => {
  const start = newGame({ seed: 1 })
  expect(act(start, rummage)).toEqual({ state: start, events: [] })
})

test('the same bush is not worth a second rummage until another one was searched', () => {
  const searched = act(atBush(), rummage).state
  expect(suggest(searched)).toBeNull()
  expect(act(searched, rummage).events).toEqual([])

  // Further east grows another one. With that searched, the first is worth a look again.
  const both = act(walkToBush(searched, east), rummage)
  expect(both.events).toHaveLength(1)
  const back = walkToBush(both.state, { x: -1, y: 0 })
  expect(suggest(back)).toEqual(rummage)
  expect(back.player.x).toBeLessThan(320)
})

test('different games find different things', () => {
  const finds = Array.from({ length: 40 }, (_, seed) => act(atBush(seed), rummage).events.flatMap(event => event.type === 'rummaged' ? [event.found] : [])[0])
  expect(new Set(finds).size).toBe(4)
})
