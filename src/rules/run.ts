import { maps } from '../maps'
import { draw } from './random'
import type { GameEvent, GameState, Jar, Outcome, Run, Stage } from './state'
import { tuning } from './tuning'

export function newRun (random: number): { run: Run, random: number } {
  const first = draw(random)
  const second = draw(first.random)
  return {
    random: second.random,
    run: {
      phase: 'cold',
      temperature: tuning.startTemperature,
      fuel: 0,
      freshSmoke: 0,
      smoke: 0,
      progress: 0,
      cuts: [
        tuning.foreshotsEnd + (first.value - 0.5) * tuning.foreshotsSpread,
        tuning.tailsBegin + (second.value - 0.5) * tuning.tailsSpread
      ],
      jar: emptyJar,
      steadySeconds: 0,
      flowingSeconds: 0,
      scorch: 0
    }
  }
}

const emptyJar: Jar = { foreshots: 0, good: 0, tails: 0 }

export function nearStill ({ area, player }: GameState): boolean {
  const [x, y] = maps[area].still
  const reach = tuning.stillReach
  return Math.abs(player.x - x - reach.x) < reach.halfWidth && Math.abs(player.y - y - reach.y) < reach.halfHeight
}

/** The share of the Mash that is in the jars. */
export const collected = ({ jar }: Run): number => jar.foreshots + jar.good + jar.tails

/** Whole jars filled by this much, as a share of the Mash. The nudge keeps a jar full but for rounding errors. */
export const jarsFrom = (share: number): number => Math.floor(share * tuning.jars + 0.02)

/** The jars to be seen beside the Still: those filling up, or once bottled those the player owns. */
export function filledJars ({ run, stock }: GameState): number {
  return run.phase === 'spent' ? stock.reduce((sum, { jars }) => sum + jars, 0) : jarsFrom(collected(run))
}

/** Which part of the Mash is running at this progress. */
function stageAt ({ cuts }: Run, progress: number): Stage {
  return progress < cuts[0] ? 'foreshots' : progress < cuts[1] ? 'good' : 'tails'
}

/** The temperature a fire with this much fuel heads for. */
const fireTemperature = (fuel: number): number => tuning.fireHeat.base + fuel * tuning.fireHeat.perFuel

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value))

const unchanged = (state: GameState): Outcome => ({ state, events: [] })

const canFeed = (state: GameState): boolean => state.pile > 0 && state.run.fuel <= tuning.maxFuel - tuning.feedRoom

function withLog (state: GameState): GameState {
  const { run } = state
  const fuel = Math.min(tuning.maxFuel, run.fuel + tuning.logFuel)
  return { ...state, pile: state.pile - 1, run: { ...run, fuel, freshSmoke: tuning.freshSmoke } }
}

export function light (state: GameState): Outcome {
  if (state.run.phase !== 'cold' || !nearStill(state) || !canFeed(state)) return unchanged(state)
  const fed = withLog(state)
  return { state: { ...fed, run: { ...fed.run, phase: 'burning' } }, events: [{ type: 'lit' }] }
}

export function feed (state: GameState): Outcome {
  if (state.run.phase !== 'burning' || !nearStill(state) || !canFeed(state)) return unchanged(state)
  return { state: withLog(state), events: [{ type: 'fed' }] }
}

export function damp (state: GameState): Outcome {
  const { run } = state
  if (run.phase !== 'burning' || !nearStill(state)) return unchanged(state)
  const damped = { ...run, fuel: run.fuel * tuning.damped.fuel, smoke: run.smoke * tuning.damped.smoke, freshSmoke: 0 }
  return { state: { ...state, run: damped }, events: [{ type: 'damped' }] }
}

/** Pours away everything collected so far, good or bad. */
export function pour (state: GameState): Outcome {
  if (state.run.phase !== 'burning' || state.run.progress === 0 || !nearStill(state)) return unchanged(state)
  return { state: { ...state, run: { ...state.run, jar: emptyJar } }, events: [{ type: 'poured' }] }
}

export function stop (state: GameState): Outcome {
  const { run } = state
  if (run.phase !== 'burning' || run.progress <= run.cuts[0] || !nearStill(state)) return unchanged(state)
  return { state: { ...state, run: { ...run, phase: 'diluting' } }, events: [{ type: 'stopped' }] }
}

/** Lets the fire burn and the Mash run for a moment. */
export function burn (run: Run, seconds: number): { run: Run, events: GameEvent[] } {
  if (run.phase !== 'burning') return { run, events: [] }
  const fuel = Math.max(0, run.fuel - seconds * (tuning.burnDown.base + run.fuel * tuning.burnDown.perFuel))
  const freshSmoke = Math.max(0, run.freshSmoke - seconds * tuning.freshSmokeFades)
  const fireSmoke = fuel < tuning.smokelessBelow ? 0 : clamp((fuel - tuning.smokeAbove) / tuning.smokeSpan, tuning.faintSmoke, 1) + freshSmoke
  const smoke = run.smoke + (clamp(fireSmoke, 0, 1) - run.smoke) * seconds * tuning.smokeFollows
  const temperature = run.temperature + (fireTemperature(fuel) - run.temperature) * seconds * tuning.heatFollows
  const burnt = { ...run, fuel, freshSmoke, smoke, temperature }
  if (temperature <= tuning.runsAbove) return { run: burnt, events: [] }

  const [low, high] = tuning.zone
  const pace = temperature < low ? tuning.runsWhenCool : temperature > high ? tuning.runsWhenHot : 1
  const progress = Math.min(1, run.progress + seconds / tuning.runSeconds * pace)
  const stage = stageAt(run, progress)
  const events: GameEvent[] = []
  if (stage !== stageAt(run, run.progress)) events.push({ type: stage === 'tails' ? 'tailsBegun' : 'foreshotsThrough' })
  if (progress === 1) events.push({ type: 'potEmpty' })
  return {
    events,
    run: {
      ...burnt,
      phase: progress === 1 ? 'diluting' : 'burning',
      progress,
      jar: { ...run.jar, [stage]: run.jar[stage] + progress - run.progress },
      steadySeconds: run.steadySeconds + (temperature >= low && temperature <= high ? seconds : 0),
      flowingSeconds: run.flowingSeconds + seconds,
      scorch: run.scorch + seconds * Math.max(0, temperature - high) * tuning.scorchPerDegree
    }
  }
}

/** The one thing worth doing at the Still while the fire burns, or null when all is well. */
export function tend (state: GameState): 'pour' | 'stop' | 'damp' | 'feed' | 'fetchWood' | null {
  const { run } = state
  const stage = stageAt(run, run.progress)
  if (stage !== 'foreshots' && run.jar.foreshots > 0) return 'pour'
  if (stage === 'tails') return 'stop'
  const [, high] = tuning.zone
  if (fireTemperature(run.fuel) > high + tuning.dampAbove && run.temperature > high - tuning.dampWithin) return 'damp'
  if (fireTemperature(run.fuel) < tuning.feedBelow) return state.pile > 0 ? 'feed' : 'fetchWood'
  return null
}
