import type { AreaMap } from '../maps'
import { tuning } from './tuning'

/** Whether something keeps feet from standing at this point. */
export function isBlocked (map: AreaMap, x: number, y: number): boolean {
  return isOutside(map, x, y) || isInCreek(map, x, y) || isAtFootOfProp(map, x, y) || isAtStill(map, x, y)
}

function isAtStill ({ still: [stillX, stillY] }: AreaMap, x: number, y: number): boolean {
  const { halfWidth, behind, inFront } = tuning.stillFoot
  return Math.abs(x - stillX) < halfWidth && y > stillY - behind && y < stillY + inFront
}

function isOutside (map: AreaMap, x: number, y: number): boolean {
  const { left, right, top, bottom } = tuning.edge
  return x < left || x > map.width - right || y < top || y > map.height - bottom
}

function isAtFootOfProp (map: AreaMap, x: number, y: number): boolean {
  return map.props.some(([, footX, footY]) =>
    Math.abs(x - footX) < tuning.footHalfWidth && y > footY - tuning.footBehind && y < footY + tuning.footInFront)
}

function isInCreek ({ creek }: AreaMap, x: number, y: number): boolean {
  return creek.some(([bx, by], i) => {
    if (i === 0) return false
    const [ax, ay] = creek[i - 1]!
    const along = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)
    const t = Math.max(0, Math.min(1, along))
    const dx = x - ax - t * (bx - ax)
    const dy = y - ay - t * (by - ay)
    return dx * dx + dy * dy < tuning.creekHalfWidth ** 2
  })
}
