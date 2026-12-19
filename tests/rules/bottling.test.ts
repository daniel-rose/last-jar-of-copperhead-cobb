import { expect, test } from 'vitest'
import { act, newGame, previewBottling, suggest, type GameState, type Suggestion } from '../../src/rules'
import { idle, offers, play } from './player'

const lit = (seed = 1): GameState => act(newGame({ seed }), { type: 'light' }).state

/** A carefully worked Run, stopped as soon as the tails begin. */
const careful = (): GameState => {
  const atTails = play(lit(), 0.3, offers('stop')).state
  return act(atTails, { type: 'stop' }).state
}

const quality = (state: GameState, water = 0.35): number => previewBottling(state, water)!.quality

test('there is nothing to bottle before the Run is over', () => {
  expect(previewBottling(lit(), 0.35)).toBeNull()
  expect(act(lit(), { type: 'bottle', water: 0.35 })).toEqual({ state: lit(), events: [] })
})

test('added water gives more jars, and tastes best in the right measure', () => {
  const done = careful()
  const [neat, right, thin] = [0, 0.35, 1].map(water => previewBottling(done, water)!)
  expect(right!.jars).toBeGreaterThan(neat!.jars)
  expect(thin!.jars).toBeGreaterThan(right!.jars)
  expect(right!.quality).toBeGreaterThan(neat!.quality)
  expect(right!.quality).toBeGreaterThan(thin!.quality)
})

test('bottling puts the jars into the player\'s possession and uses up the Mash', () => {
  const done = careful()
  const preview = previewBottling(done, 0.35)!
  expect(preview.jars).toBeGreaterThan(8)
  expect(preview.quality).toBeGreaterThan(70)
  expect(done.stock).toEqual([])

  const { state, events } = act(done, { type: 'bottle', water: 0.35 })
  expect(events).toEqual([{ type: 'bottled', ...preview }])
  expect(state.stock).toEqual([preview])
  expect(state.run.phase).toBe('spent')
  expect(suggest(state)).toBeNull()
  expect(act(state, { type: 'light' }).state).toEqual(state)
  expect(act(state, { type: 'bottle', water: 0.35 }).state).toEqual(state)
})

test('water outside what a jar can take counts as none, or as much as there is Mash', () => {
  const done = careful()
  expect(previewBottling(done, -1)).toEqual(previewBottling(done, 0))
  expect(previewBottling(done, 7)).toEqual(previewBottling(done, 1))
})

test('Foreshots left in the jars spoil the quality', () => {
  // Never pours: waits for the tails with everything still in the jars, then stops.
  let state = lit()
  state = play(state, 0.3, offers('pour')).state
  for (let i = 0; i < 3000 && state.run.progress < state.run.cuts[1]; i++) {
    const todo = suggest(state)
    if (todo?.type === 'feed' || todo?.type === 'damp') state = act(state, todo).state
    state = idle(state, 0.2)
  }
  expect(quality(act(state, { type: 'stop' }).state)).toBeLessThan(quality(careful()) - 20)
})

test('tails left in the jars spoil the quality', () => {
  const late = play(lit(), 0.3, offers('stop')).state
  const overdue = idle(late, 20)
  expect(quality(act(overdue, { type: 'stop' }).state)).toBeLessThan(quality(careful()) - 3)
})

/** A whole Run by someone who pours and stops on time, but treats the fire their own way. */
function tendFire (fire: (state: GameState) => Suggestion | null): GameState {
  const choose = (state: GameState): Suggestion | null => {
    const todo = suggest(state)
    return todo?.type === 'pour' || todo?.type === 'stop' ? todo : fire(state)
  }
  const played = play(lit(), 0.3, state => state.run.phase !== 'burning', choose).state
  expect(played.run.phase).toBe('diluting')
  return played
}

test('a fire left roaring scorches the Mash, and one left to die down is unsteady', () => {
  const roaring = tendFire(state => state.run.fuel < 90 ? { type: 'feed' } : null)
  const dying = tendFire(state => state.run.temperature < 50 ? { type: 'feed' } : null)
  expect(roaring.run.scorch).toBeGreaterThan(1)
  expect(quality(roaring)).toBeLessThan(quality(careful()) - 15)
  expect(quality(dying)).toBeLessThan(quality(careful()) - 15)
})
