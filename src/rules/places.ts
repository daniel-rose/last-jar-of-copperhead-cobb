import type { AreaName, GameMap, Point } from '../maps'
import { isInside } from './ground'
import { tuning } from './tuning'

export function areaOf (map: GameMap, { x, y }: Point): AreaName {
  return map.areas.find(area => isInside(area, x, y))?.name ?? 'woods'
}

/** The signpost being read: a new one once it is close, the old one until it is well behind. */
export function signInReach (map: GameMap, { x, y }: Point, reading: string | null): string | null {
  const near = (id: string | null, reach: number): boolean =>
    map.signs.some(sign => sign.id === id && Math.hypot(x - sign.x, y - sign.y) < reach)
  if (near(reading, tuning.signReach + tuning.signLeeway)) return reading
  return map.signs.find(sign => near(sign.id, tuning.signReach))?.id ?? null
}
