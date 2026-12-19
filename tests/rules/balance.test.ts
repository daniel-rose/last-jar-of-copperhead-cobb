// Simulated players of different reaction speed work a whole Run. See the spec's balance check.
import { expect, test } from 'vitest'
import { previewBottling } from '../../src/rules'
import { playRun } from './player'

const games = 30

function results (react: number) {
  return Array.from({ length: games }, (_, seed) => {
    const { state } = playRun({ seed, react })
    return { done: state.run.phase === 'diluting', ...previewBottling(state, 0.35) ?? { jars: 0, quality: 0 } }
  })
}

const average = (list: ReturnType<typeof results>, of: 'jars' | 'quality'): number =>
  list.reduce((sum, result) => sum + result[of], 0) / list.length

/** A Run worth having: at least half the jars, of quality that sells. */
const succeeded = (result: ReturnType<typeof results>[number]): boolean =>
  result.done && result.jars >= 8 && result.quality >= 50

test('a slow beginner usually succeeds', () => {
  expect(results(3).filter(succeeded).length).toBeGreaterThanOrEqual(games * 0.8)
})

test('a quick player does better than a sleepy one', () => {
  const quick = results(0.5)
  const sleepy = results(12)
  expect(average(quick, 'quality')).toBeGreaterThan(average(sleepy, 'quality') + 10)
  expect(quick.filter(succeeded)).toHaveLength(games)
})
