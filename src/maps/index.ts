// Map data shared by both layers: the rules use it for collision, the presentation draws it,
// and tools/art/generate.py paints the ground from it. The maps are edited in Tiled; everything on them
// is an object, told apart by its class ("type" in the file) and, where it matters, its name.
import county from './county.json'

export interface Point { readonly x: number, readonly y: number }
export interface Rect extends Point { readonly width: number, readonly height: number }

export type PropName = 'oak1' | 'oak2' | 'spruce1' | 'spruce2' | 'rock' | 'stump'
export type BuildingName = 'store_general' | 'store_hardware' | 'house1' | 'house2' | 'hut'
export type AreaName = 'town' | 'farm' | 'woods'
export type PlaceKind = 'shop' | 'customer' | 'partner' | 'farmer' | 'clearing' | 'recipe'

/** A spot that a feature of the game is tied to. */
export interface Place extends Point { readonly kind: PlaceKind, readonly id: string }
export interface Sign extends Point { readonly id: string }

export interface GameMap {
  readonly width: number
  readonly height: number
  readonly start: Point
  /** Named stretches of land; whatever lies in none of them is woods. */
  readonly areas: ReadonlyArray<Rect & { readonly name: AreaName }>
  readonly creek: readonly Point[]
  /** Where the creek can be crossed. */
  readonly bridges: readonly Rect[]
  /** The ground each building stands on. Its sprite sits on the front edge. */
  readonly buildings: ReadonlyArray<Rect & { readonly name: BuildingName }>
  /** Solid things, placed by the middle of their foot. */
  readonly props: ReadonlyArray<Point & { readonly name: PropName }>
  readonly bushes: readonly Point[]
  readonly places: readonly Place[]
  readonly signs: readonly Sign[]
}

interface TiledObject extends Rect {
  readonly name: string
  readonly type: string
  readonly polyline?: readonly Point[]
}
interface TiledMap {
  readonly width: number
  readonly height: number
  readonly tilewidth: number
  readonly tileheight: number
  readonly layers: ReadonlyArray<{ readonly name: string, readonly objects: readonly TiledObject[] }>
}

function read (map: TiledMap): GameMap {
  const layer = (name: string): readonly TiledObject[] => {
    const found = map.layers.find(layer => layer.name === name)
    if (!found) throw new Error(`The map has no layer "${name}"`)
    return found.objects
  }
  const rect = ({ x, y, width, height }: TiledObject): Rect => ({ x, y, width, height })
  const ground = layer('ground')
  const creek = ground.find(object => object.type === 'creek')
  const start = layer('places').find(object => object.type === 'start')
  if (!creek?.polyline || !start) throw new Error('The map needs a creek and a start')
  return {
    width: map.width * map.tilewidth,
    height: map.height * map.tileheight,
    start: { x: start.x, y: start.y },
    areas: layer('areas').map(object => ({ ...rect(object), name: object.name as AreaName })),
    creek: creek.polyline.map(({ x, y }) => ({ x: creek.x + x, y: creek.y + y })),
    bridges: ground.filter(object => object.type === 'bridge').map(rect),
    buildings: layer('buildings').map(object => ({ ...rect(object), name: object.type as BuildingName })),
    props: layer('props').map(({ type, x, y }) => ({ name: type as PropName, x, y })),
    bushes: layer('bushes').map(({ x, y }) => ({ x, y })),
    places: layer('places').filter(object => object.type !== 'start')
      .map(({ type, name, x, y }) => ({ kind: type as PlaceKind, id: name, x, y })),
    signs: layer('signs').map(({ name, x, y }) => ({ id: name, x, y }))
  }
}

export const maps = { county: read(county) }
export type MapName = keyof typeof maps
