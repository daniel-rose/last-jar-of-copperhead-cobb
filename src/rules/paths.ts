import type { GameMap, Point } from '../maps'
import { isBlocked } from './ground'
import { tuning } from './tuning'

/** How many steps of the grid each of its points is away from a goal; -1 where there is no way. */
interface Field {
  readonly columns: number
  readonly rows: number
  readonly steps: Int32Array
}

const cell = tuning.gridCell
const middle = (column: number, row: number): Point => ({ x: (column + 0.5) * cell, y: (row + 0.5) * cell })

/** Whether the straight line between two points is free all the way. */
function isClear (map: GameMap, from: Point, to: Point): boolean {
  const pieces = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2))
  for (let i = 1; i <= pieces; i++) {
    if (isBlocked(map, from.x + (to.x - from.x) * i / pieces, from.y + (to.y - from.y) * i / pieces)) return false
  }
  return true
}

function neighbours (columns: number, rows: number, index: number): number[] {
  const column = index % columns
  const row = Math.floor(index / columns)
  const found = []
  if (column > 0) found.push(index - 1)
  if (column < columns - 1) found.push(index + 1)
  if (row > 0) found.push(index - columns)
  if (row < rows - 1) found.push(index + columns)
  return found
}

const pointAt = ({ columns }: Field, index: number): Point => middle(index % columns, Math.floor(index / columns))

/** The grid points around a position that it can be left for in a straight line, nearest first. */
function around (map: GameMap, columns: number, rows: number, at: Point): number[] {
  const column = Math.floor(at.x / cell)
  const row = Math.floor(at.y / cell)
  const found: Array<{ index: number, distance: number }> = []
  for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
    for (let c = Math.max(0, column - 1); c <= Math.min(columns - 1, column + 1); c++) {
      const point = middle(c, r)
      if (isClear(map, at, point)) found.push({ index: r * columns + c, distance: Math.hypot(point.x - at.x, point.y - at.y) })
    }
  }
  return found.sort((a, b) => a.distance - b.distance).map(({ index }) => index)
}

function fieldTowards (map: GameMap, goal: Point): Field {
  const columns = Math.floor(map.width / cell)
  const rows = Math.floor(map.height / cell)
  const steps = new Int32Array(columns * rows).fill(-1)
  const field = { columns, rows, steps }
  const queue = around(map, columns, rows, goal)
  for (const index of queue) steps[index] = 0
  for (let head = 0; head < queue.length; head++) {
    const from = queue[head]!
    for (const next of neighbours(columns, rows, from)) {
      if (steps[next] !== -1 || !isClear(map, pointAt(field, from), pointAt(field, next))) continue
      steps[next] = steps[from]! + 1
      queue.push(next)
    }
  }
  return field
}

/** The grid points to walk over from a position to the goal of the field, or none if there is no way. */
function descend (map: GameMap, field: Field, from: Point, most: number): Point[] {
  const { columns, rows, steps } = field
  let index = around(map, columns, rows, from).find(index => steps[index]! >= 0)
  const way: Point[] = []
  while (index !== undefined && way.length < most) {
    const here = pointAt(field, index)
    way.push(here)
    const left: number = steps[index]!
    index = neighbours(columns, rows, index).find(next => steps[next] === left - 1 && isClear(map, here, pointAt(field, next)))
  }
  return way
}

/** Points to walk to one after another, ending at the goal. */
export function routeBetween (map: GameMap, from: Point, goal: Point): Point[] {
  const way = descend(map, fieldTowards(map, goal), from, Infinity)
  return way.length ? [...way, { x: goal.x, y: goal.y }] : []
}

// The way home is asked for all the time and never changes, so it is worked out once per map.
const homeFields = new WeakMap<GameMap, Field>()

/** The direction of length 1 in which to set off for the start of the map. */
export function directionHome (map: GameMap, from: Point): Point | null {
  let field = homeFields.get(map)
  if (!field) homeFields.set(map, field = fieldTowards(map, map.start))
  const way = descend(map, field, from, tuning.lookAhead)
  // The furthest of the next points that is in plain sight, so the direction does not zigzag with the grid.
  const distance = ({ x, y }: Point): number => Math.hypot(x - from.x, y - from.y)
  // With none in sight, as on the very edge of a bridge, step back onto the grid first.
  const aim = way.findLast(point => distance(point) > 0.5 && isClear(map, from, point)) ?? way.find(point => distance(point) > 0)
  if (!aim) return null
  const length = distance(aim)
  return { x: (aim.x - from.x) / length, y: (aim.y - from.y) / length }
}
