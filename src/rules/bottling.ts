import type { Batch, GameState, Outcome, Run } from './state'
import { tuning } from './tuning'

/** What the finished Run would fill into jars with this much water, or null when there is no finished Run. */
export function previewBottling ({ run }: GameState, water: number): Batch | null {
  if (run.phase !== 'diluting') return null
  const added = Math.max(0, Math.min(1, water))
  // The nudge keeps a jar which is full but for rounding errors.
  const jars = Math.floor(collected(run) * tuning.jars * (1 + added) + 0.02)
  return { jars, quality: jars && quality(run, added) }
}

/** The share of the Mash that is in the jars. */
const collected = ({ jar }: Run): number => jar.foreshots + jar.good + jar.tails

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
  const batch = previewBottling(state, water)
  if (!batch) return { state, events: [] }
  const stock = batch.jars ? [...state.stock, batch] : state.stock
  return { state: { ...state, stock, run: { ...state.run, phase: 'spent' } }, events: [{ type: 'bottled', ...batch }] }
}
