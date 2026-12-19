import type { AreaMap } from '../maps'
import { isBlocked } from './ground'
import type { Facing, Movement, Player } from './state'
import { tuning } from './tuning'

export function walk (map: AreaMap, player: Player, movement: Movement, seconds: number): Player {
  const length = Math.sqrt(movement.x ** 2 + movement.y ** 2)
  if (length === 0) return player.walking ? { ...player, walking: false } : player
  const distance = tuning.walkSpeed * seconds / Math.max(1, length)
  // One axis at a time, so that the character slides along an obstacle instead of sticking to it.
  let { x, y } = player
  if (!isBlocked(map, x + movement.x * distance, y)) x += movement.x * distance
  if (!isBlocked(map, x, y + movement.y * distance)) y += movement.y * distance
  return { x, y, facing: facing(movement), walking: x !== player.x || y !== player.y }
}

function facing ({ x, y }: Movement): Facing {
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right'
  return y < 0 ? 'up' : 'down'
}
