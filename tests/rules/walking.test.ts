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

// East of the start stands an oak at x 360, y 504. Walking along y 500 leads straight into its trunk.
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

const at = (x: number, y: number) => {
  const start = newGame({ seed: 1 })
  return { ...start, player: { ...start.player, x, y } }
}

// The creek runs from north to south; its middle is near x 777 at y 600.
test('the creek stops the character at the bank', () => {
  const atBank = advance(at(700, 600), right, 5).state
  expect(atBank.player.x).toBeGreaterThan(748)
  expect(atBank.player.x).toBeLessThan(764)
  expect(advance(atBank, right, 5).state.player.x).toBe(atBank.player.x)
})

test('a bridge leads across the creek', () => {
  expect(advance(at(700, 502), right, 2).state.player.x).toBeGreaterThan(820)
})

test.each([
  ['west', { x: -1, y: 0 }],
  ['south', { x: 0, y: 1 }],
  ['north', { x: 0, y: -1 }]
])('the character cannot leave the map to the %s', (_name, movement) => {
  const { player } = advance(newGame({ seed: 1 }), movement, 60).state
  expect(player.x).toBeGreaterThan(0)
  expect(player.y).toBeGreaterThan(0)
  expect(player.y).toBeLessThanOrEqual(960)
})

test('nobody walks through a campfire', () => {
  // One burns in town at x 262, y 520.
  expect(advance(at(262, 500), { x: 0, y: 1 }, 3).state.player.y).toBeLessThanOrEqual(514)
})
