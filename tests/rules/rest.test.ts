import { expect, test } from 'vitest'
import { act, advance, calendar, newGame, type GameState } from '../../src/rules'

const stay = { x: 0, y: 0 }
const day = 13 * 60
const wait = (state: GameState, seconds: number): GameState => advance(state, stay, seconds).state
const rest = (state: GameState, until: number): GameState => act(state, { type: 'rest', until }).state

test('resting until morning skips to the next 6:00', () => {
  const { state, events } = act(newGame({ seed: 1 }), { type: 'rest', until: 6 })
  expect(calendar(state)).toMatchObject({ day: 2, hour: 6, minute: 0 })
  expect(events).toEqual([{ type: 'rested', until: 6 }])
})

test('resting until later the same day stays on that day', () => {
  expect(calendar(rest(newGame({ seed: 1 }), 18))).toMatchObject({ day: 1, hour: 18, minute: 0 })
})

test('resting until the hour it is now lasts a whole day', () => {
  expect(calendar(rest(newGame({ seed: 1 }), 8))).toMatchObject({ day: 2, hour: 8, minute: 0 })
})

test('resting leaves the game as if the time had been played', () => {
  const start = newGame({ seed: 1 })
  const rested = rest(start, 22)
  // 8:00 to 22:00 is 14 game hours, here played frame by frame.
  let played = start
  for (let i = 0; i < 14 * day / 24 * 10; i++) played = wait(played, 0.1)
  expect(rested.time).toBeCloseTo(played.time, 6)
  expect({ ...rested, time: 0 }).toEqual({ ...played, time: 0 })
  expect(calendar(played)).toEqual(calendar(rested))
})

test('resting at the end of a season brings the next one', () => {
  let state = newGame({ seed: 1 })
  for (let i = 0; i < 7; i++) state = rest(state, 6)
  expect(calendar(state)).toMatchObject({ season: 'summer', day: 1, hour: 6 })
})

test('resting stops the character in their tracks', () => {
  const walking = advance(newGame({ seed: 1 }), { x: 1, y: 0 }, 0.1).state
  expect(rest(walking, 12).player.walking).toBe(false)
})

test.each([-1, 24, 6.5, NaN])('nobody can rest until %s o\'clock', until => {
  const start = newGame({ seed: 1 })
  expect(act(start, { type: 'rest', until })).toEqual({ state: start, events: [] })
})
