import type { GameMap, Point, Rect } from '../maps'
import { tuning } from './tuning'

/** Whether something keeps feet from standing at this point. */
export function isBlocked (map: GameMap, x: number, y: number): boolean {
  return isOutside(map, x, y) || isInCreek(map, x, y) || isInBuilding(map, x, y) || isAtFootOfProp(map, x, y) ||
    isAtStill(map, x, y)
}

function isAtStill ({ still }: GameMap, x: number, y: number): boolean {
  const { halfWidth, behind, inFront } = tuning.stillFoot
  return Math.abs(x - still.x) < halfWidth && y > still.y - behind && y < still.y + inFront
}

export const isInside = (rect: Rect, x: number, y: number): boolean =>
  x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height

function isOutside (map: GameMap, x: number, y: number): boolean {
  const { left, right, top, bottom } = tuning.edge
  return x < left || x > map.width - right || y < top || y > map.height - bottom
}

function isInBuilding ({ buildings }: GameMap, x: number, y: number): boolean {
  return buildings.some(building => isInside(building, x, y))
}

// A map has hundreds of trees, so they and the campfires are sorted into columns once, and only the near ones looked at.
const columnWidth = 32
const columns = new WeakMap<GameMap, Point[][]>()

function propsByColumn (map: GameMap): Point[][] {
  let sorted = columns.get(map)
  if (sorted) return sorted
  sorted = Array.from({ length: Math.ceil(map.width / columnWidth) }, () => [])
  for (const prop of [...map.props, ...map.fires]) {
    const first = Math.floor((prop.x - tuning.footHalfWidth) / columnWidth)
    const last = Math.floor((prop.x + tuning.footHalfWidth) / columnWidth)
    for (let i = first; i <= last; i++) sorted[i]?.push(prop)
  }
  columns.set(map, sorted)
  return sorted
}

function isAtFootOfProp (map: GameMap, x: number, y: number): boolean {
  return propsByColumn(map)[Math.floor(x / columnWidth)]?.some(foot =>
    Math.abs(x - foot.x) < tuning.footHalfWidth && y > foot.y - tuning.footBehind && y < foot.y + tuning.footInFront) ?? false
}

function isInCreek ({ creek, bridges }: GameMap, x: number, y: number): boolean {
  if (bridges.some(bridge => isInside(bridge, x, y))) return false
  return creek.some((b, i) => {
    if (i === 0) return false
    const a = creek[i - 1]!
    const along = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)
    const t = Math.max(0, Math.min(1, along))
    const dx = x - a.x - t * (b.x - a.x)
    const dy = y - a.y - t * (b.y - a.y)
    return dx * dx + dy * dy < tuning.creekHalfWidth ** 2
  })
}
