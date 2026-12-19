import { expect, test } from 'vitest'
import { act, advance, newGame, suggest, type GameEvent, type GameState } from '../../src/rules'

const directions = [{ x: 1, y: 0 }, { x: 0, y: -1 }, { x: -0.7, y: 0.7 }, { x: 0.2, y: 0.9 }, { x: -1, y: -0.3 }, { x: 0, y: 0 }]

/** Wanders through the woods and takes every action on offer. */
function play (state: GameState, from: number, to: number): { state: GameState, events: GameEvent[] } {
  const events: GameEvent[] = []
  for (let i = from; i < to; i++) {
    const direction = directions[Math.floor(i / 50) % directions.length]!
    const moved = advance(state, direction, 1 / 60 + (i % 3) / 500)
    const todo = suggest(moved.state)
    const acted = todo ? act(moved.state, todo) : { state: moved.state, events: [] }
    events.push(...moved.events, ...acted.events)
    state = acted.state
  }
  return { state, events }
}

test('the same seed and the same inputs give the same game', () => {
  const first = play(newGame({ seed: 7 }), 0, 6000)
  expect(first.events.length).toBeGreaterThan(1)
  expect(play(newGame({ seed: 7 }), 0, 6000)).toEqual(first)
})

test('a game written to JSON and read back continues as if nothing had happened', () => {
  const whole = play(newGame({ seed: 7 }), 0, 6000).state
  const half = play(newGame({ seed: 7 }), 0, 3000).state
  const reread = JSON.parse(JSON.stringify(half)) as GameState
  expect(reread).toEqual(half)
  expect(play(reread, 3000, 6000).state).toEqual(whole)
})
