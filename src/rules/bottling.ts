import type { Bottled, GameState, Outcome, Run } from './state'
import { collected, jarsFrom } from './run'
import { tuning } from './tuning'

/** What the finished Run would fill into jars with this much water, or null when there is no finished Run. */
export function previewBottling ({ run }: GameState, water: number): Bottled | null {
  if (run.phase !== 'diluting') return null
  const added = Math.max(0, Math.min(1, water))
  const jars = jarsFrom(collected(run) * (1 + added))
  return { jars, quality: jars && quality(run, added) }
}

function quality (run: Run, water: number): number {
  const { base, steady, foreshots, tails, scorch, water: wrongWater } = tuning.quality
  const total = collected(run)
  const steadyShare = run.flowingSeconds && run.steadySeconds / run.flowingSeconds
  const offTaste = Math.max(0, Math.abs(water - tuning.water.best) - tuning.water.harmless)
  const points = base + steady * steadyShare - foreshots * run.jar.foreshots / total - tails * run.jar.tails / total -
    scorch * run.scorch - wrongWater * offTaste
  return Math.round(Math.max(0, Math.min(100, points)) * tuning.mashBest / 100)
}

export function bottle (state: GameState, water: number): Outcome {
  const bottled = previewBottling(state, water)
  if (!bottled) return { state, events: [] }
  const stock = bottled.jars ? [...state.stock, bottled] : state.stock
  return { state: { ...state, stock, run: { ...state.run, phase: 'spent' } }, events: [{ type: 'bottled', ...bottled }] }
}
