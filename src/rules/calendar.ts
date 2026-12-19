import type { GameState } from './state'
import { tuning } from './tuning'

export const seasons = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = typeof seasons[number]

/** What the time of a game means. */
export interface Calendar {
  readonly year: number
  readonly season: Season
  /** Day within the season, from 1. */
  readonly day: number
  readonly hour: number
  readonly minute: number
  /** 0 in daylight, 1 in the dead of night. */
  readonly darkness: number
}

export const startTime = tuning.startHour / 24 * tuning.daySeconds

export function calendar ({ time }: GameState): Calendar {
  // The small addition keeps a full minute from reading as the one before, after adding up many short times.
  const minutes = Math.floor(time / tuning.daySeconds * 24 * 60 + 1e-6)
  const days = Math.floor(minutes / (24 * 60))
  const season = Math.floor(days / tuning.daysPerSeason)
  const minuteOfDay = minutes % (24 * 60)
  return {
    year: 1 + Math.floor(season / seasons.length),
    season: seasons[season % seasons.length]!,
    day: 1 + days % tuning.daysPerSeason,
    hour: Math.floor(minuteOfDay / 60),
    minute: minuteOfDay % 60,
    darkness: darkness(minuteOfDay / 60)
  }
}

function darkness (hour: number): number {
  const through = ([from, to]: readonly number[]): number => Math.max(0, Math.min(1, (hour - from!) / (to! - from!)))
  return hour < 12 ? 1 - through(tuning.dawn) : through(tuning.dusk)
}
