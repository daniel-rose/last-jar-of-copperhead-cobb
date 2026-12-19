import { expect, test } from 'vitest'
import { act, advance, newGame, suggest, type GameState, type Movement } from '../../src/rules'

const east = { x: 1, y: 0 }
const rummage = { type: 'rummage' } as const

/** Walks until there is something to do. */
function walkToBush (state: GameState, direction: Movement): GameState {
  for (let i = 0; i < 1000 && suggest(state)?.type !== 'rummage'; i++) state = advance(state, direction, 0.05).state
  return state
}

/** A bush grows a short walk east of the start. */
const atBush = (seed = 1): GameState => walkToBush(newGame({ seed }), east)

test('a bush nearby is worth a rummage', () => {
  expect(suggest(newGame({ seed: 1 }))).not.toEqual(rummage)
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
  const finds = Array.from({ length: 40 }, (_, seed) => {
    const event = act(atBush(seed), rummage).events[0]
    return event?.type === 'rummaged' ? event.found : undefined
  })
  expect(new Set(finds).size).toBe(4)
})
