import { expect, test } from 'vitest'
import { advance, newGame } from '../../src/rules'

const right = { x: 1, y: 0 }

test('the character walks in the direction of the movement input', () => {
  const before = newGame({ seed: 1 })
  const { state: after } = advance(before, right, 0.5)
  expect(after.player.x).toBeGreaterThan(before.player.x + 10)
  expect(after.player.y).toBe(before.player.y)
  expect(after.player).toMatchObject({ facing: 'right', walking: true })
})

test('walking diagonally is not faster than walking straight', () => {
  const start = newGame({ seed: 1 })
  const { player } = advance(start, { x: 1, y: 1 }, 0.5).state
  const straight = advance(start, right, 0.5).state.player.x - start.player.x
  const diagonal = Math.hypot(player.x - start.player.x, player.y - start.player.y)
  expect(diagonal).toBeCloseTo(straight)
})

test('a half-pushed stick walks at half speed', () => {
  const start = newGame({ seed: 1 })
  const full = advance(start, right, 0.5).state.player.x - start.player.x
  const half = advance(start, { x: 0.5, y: 0 }, 0.5).state.player.x - start.player.x
  expect(half).toBeCloseTo(full / 2)
})

test('the character stops when the input stops', () => {
  const walking = advance(newGame({ seed: 1 }), right, 0.5).state
  const standing = advance(walking, { x: 0, y: 0 }, 0.5).state
  expect(standing.player).toEqual({ ...walking.player, walking: false })
})

test('the Still stands in the way', () => {
  const { player } = advance(newGame({ seed: 1 }), { x: 0, y: -1 }, 2).state
  expect(player.y).toBeGreaterThan(178)
})

// East of the start stands an oak at x 360, y 200. Walking along y 196 leads straight into its trunk.
test('a tree stops the character', () => {
  const atTree = advance(newGame({ seed: 1 }), right, 5).state.player
  expect(atTree.x).toBeGreaterThan(340)
  expect(atTree.x).toBeLessThan(360)
  expect(atTree.walking).toBe(false)
})

test('the character slides along a tree when walking at it diagonally', () => {
  const atTree = advance(newGame({ seed: 1 }), right, 5).state
  const past = advance(atTree, { x: 1, y: 1 }, 1).state.player
  expect(past.x).toBeGreaterThan(367)
})

// North of the start stands the Still. Past it to the east and then north runs a trail; following it east
// ends at the creek, whose middle is near x 466 there.
test('the creek stops the character at the bank', () => {
  const pastStill = advance(newGame({ seed: 1 }), right, 0.8).state
  const onTrail = advance(pastStill, { x: 0, y: -1 }, 1.5).state
  const atBank = advance(onTrail, right, 10).state
  expect(atBank.player.x).toBeGreaterThan(440)
  expect(atBank.player.x).toBeLessThan(456)
  expect(advance(atBank, right, 5).state.player.x).toBe(atBank.player.x)
})

test.each([
  ['west', { x: -1, y: 0 }],
  ['south', { x: 0, y: 1 }],
  ['north', { x: 0, y: -1 }]
])('the character cannot leave the woods to the %s', (_name, movement) => {
  const { player } = advance(newGame({ seed: 1 }), movement, 60).state
  expect(player.x).toBeGreaterThan(0)
  expect(player.y).toBeGreaterThan(0)
  expect(player.y).toBeLessThanOrEqual(400)
})
