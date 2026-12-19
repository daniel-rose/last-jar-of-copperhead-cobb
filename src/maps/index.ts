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
  /** Campfires, placed by the middle of their foot. They shine at night. */
  readonly fires: readonly Point[]
  readonly places: readonly Place[]
  /** The Still, placed by the middle of its foot. */
  readonly still: Point
  /** Where firewood is found. */
  readonly wood: readonly Point[]
  readonly signs: readonly Sign[]
}

// Names typed in Tiled are checked on reading, so that a slip shows up at once instead of as a missing tree.
const propNames: readonly PropName[] = ['oak1', 'oak2', 'spruce1', 'spruce2', 'rock', 'stump']
const buildingNames: readonly BuildingName[] = ['store_general', 'store_hardware', 'house1', 'house2', 'hut']
const areaNames: readonly AreaName[] = ['town', 'farm', 'woods']
const placeKinds: readonly PlaceKind[] = ['shop', 'customer', 'partner', 'farmer', 'clearing', 'recipe']

function known<T extends string> (names: readonly T[], value: string): T {
  if (!(names as readonly string[]).includes(value)) throw new Error(`The map has an unknown "${value}"`)
  return value as T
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
  const still = layer('stills')[0]
  if (!creek?.polyline || !start || !still) throw new Error('The map needs a creek, a start and a Still')
  return {
    width: map.width * map.tilewidth,
    height: map.height * map.tileheight,
    start: { x: start.x, y: start.y },
    areas: layer('areas').map(object => ({ ...rect(object), name: known(areaNames, object.name) })),
    creek: creek.polyline.map(({ x, y }) => ({ x: creek.x + x, y: creek.y + y })),
    bridges: ground.filter(object => object.type === 'bridge').map(rect),
    buildings: layer('buildings').map(object => ({ ...rect(object), name: known(buildingNames, object.type) })),
    props: layer('props').map(({ type, x, y }) => ({ name: known(propNames, type), x, y })),
    bushes: layer('bushes').map(({ x, y }) => ({ x, y })),
    fires: layer('fires').map(({ x, y }) => ({ x, y })),
    places: layer('places').filter(object => object.type !== 'start')
      .map(({ type, name, x, y }) => ({ kind: known(placeKinds, type), id: name, x, y })),
    still: { x: still.x, y: still.y },
    wood: layer('wood').map(({ x, y }) => ({ x, y })),
    signs: layer('signs').map(({ name, x, y }) => ({ id: name, x, y }))
  }
}

export const maps = { county: read(county) }
export type MapName = keyof typeof maps
