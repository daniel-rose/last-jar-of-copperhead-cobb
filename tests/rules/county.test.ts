import { describe, expect, test } from 'vitest'
import { advance, areaAt, newGame, places, route, wayHome, type GameState, type PlaceKind } from '../../src/rules'

const home = newGame({ seed: 1 })
const at = (x: number, y: number): GameState => ({ ...home, player: { ...home.player, x, y } })

/** Walks a route with the ordinary movement, so that whatever blocks the player blocks this too. */
function follow (state: GameState, points: ReadonlyArray<{ x: number, y: number }>): GameState {
  for (const point of points) {
    for (let i = 0; i < 40; i++) {
      const x = point.x - state.player.x
      const y = point.y - state.player.y
      const left = Math.hypot(x, y)
      if (left < 0.5) break
      state = advance(state, { x: x / left, y: y / left }, Math.min(0.1, left / 66)).state
    }
  }
  return state
}

/** Does nothing but walk where the way home points, and tells whether that ends in town. */
function followWayHome (state: GameState): boolean {
  for (let i = 0; i < 2000; i++) {
    const way = wayHome(state)
    if (!way) return areaAt(state) === 'town'
    state = advance(state, way, 0.1).state
  }
  return false
}

const distance = (state: GameState, to: { x: number, y: number }): number =>
  Math.hypot(state.player.x - to.x, state.player.y - to.y)

test('the map marks the places later features need', () => {
  const count = (kind: PlaceKind): number => places(home).filter(place => place.kind === kind).length
  expect(count('shop')).toBe(2)
  expect(count('customer')).toBeGreaterThanOrEqual(4)
  expect(count('partner')).toBe(3)
  expect(count('farmer')).toBe(1)
  expect(count('clearing')).toBeGreaterThanOrEqual(4)
  expect(count('recipe')).toBe(1)
  expect(new Set(places(home).map(place => place.id)).size).toBe(places(home).length)
})

describe.each(places(home))('$id', place => {
  test('can be reached on foot', () => {
    expect(distance(follow(home, route(home, place)), place)).toBeLessThan(8)
  })

  test('is left behind by following the way home', () => {
    expect(followWayHome(at(place.x, place.y))).toBe(true)
  })
})

test('the game starts in town, where no way home is needed', () => {
  expect(areaAt(home)).toBe('town')
  expect(wayHome(home)).toBeNull()
})

test('the farm and the woods are told apart from the town', () => {
  const named = (kind: PlaceKind) => places(home).filter(place => place.kind === kind).map(place => areaAt(at(place.x, place.y)))
  expect(named('farmer')).toEqual(['farm'])
  expect(new Set(named('clearing'))).toEqual(new Set(['woods']))
  expect(new Set(named('shop'))).toEqual(new Set(['town']))
})

test('walls stop the character', () => {
  const [store] = places(home).filter(place => place.id === 'general-store')
  const inside = advance(at(store!.x, store!.y), { x: 0, y: -1 }, 3).state
  expect(inside.player.y).toBeGreaterThan(store!.y - 24)
})

test('walking up to a signpost reads it, once per visit', () => {
  let state = home
  const read: string[] = []
  for (const point of route(home, places(home).find(place => place.kind === 'recipe')!)) {
    for (let i = 0; i < 40 && distance(state, point) >= 0.5; i++) {
      const left = distance(state, point)
      const next = advance(state, { x: (point.x - state.player.x) / left, y: (point.y - state.player.y) / left }, Math.min(0.1, left / 66))
      for (const event of next.events) if (event.type === 'sign') read.push(event.sign)
      state = next.state
    }
  }
  expect(read.length).toBeGreaterThan(0)
  expect(read).toEqual([...new Set(read)])
})
