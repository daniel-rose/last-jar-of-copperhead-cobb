import { expect, test } from 'vitest'
import { advance, calendar, newGame, type GameState } from '../../src/rules'

const stay = { x: 0, y: 0 }
/** A day takes 13 minutes. */
const day = 13 * 60
const wait = (state: GameState, seconds: number): GameState => advance(state, stay, seconds).state

test('a new game begins on a spring morning', () => {
  expect(calendar(newGame({ seed: 1 }))).toMatchObject({ year: 1, season: 'spring', day: 1, hour: 8, minute: 0 })
})

test('the clock runs through a whole day in 13 minutes', () => {
  const start = newGame({ seed: 1 })
  expect(calendar(wait(start, day / 4))).toMatchObject({ day: 1, hour: 14, minute: 0 })
  expect(calendar(wait(start, day))).toMatchObject({ day: 2, hour: 8, minute: 0 })
})

test('a season lasts 7 days and the year repeats', () => {
  let state = newGame({ seed: 1 })
  const seen: string[] = []
  for (let i = 0; i < 29; i++) {
    const { year, season, day: date } = calendar(state)
    seen.push(`${year} ${season} ${date}`)
    state = wait(state, day)
  }
  expect([seen[0], seen[6], seen[7], seen[14], seen[21], seen[27], seen[28]]).toEqual(
    ['1 spring 1', '1 spring 7', '1 summer 1', '1 autumn 1', '1 winter 1', '1 winter 7', '2 spring 1'])
})

test('it is light by day, dark at night, and dusk and dawn are in between', () => {
  const start = newGame({ seed: 1 })
  /** How dark it is so many game hours after the start at 8:00. */
  const darknessAfter = (hours: number): number => calendar(wait(start, hours * day / 24)).darkness
  expect(darknessAfter(4)).toBe(0) // noon
  expect(darknessAfter(16)).toBe(1) // midnight
  expect(darknessAfter(12)).toBeCloseTo(0.5) // 20:00
  expect(darknessAfter(22)).toBeCloseTo(0.5) // 6:00
})
