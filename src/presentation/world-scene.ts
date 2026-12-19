import Phaser from 'phaser'
import atlas from '../assets/atlas.json'
import { maps, type BuildingName, type GameMap } from '../maps'
import { calendar, seasons, type Facing, type Movement, type Season } from '../rules'
import { Night, type Light } from './night'
import type { Session } from './session'

type Sprite = keyof typeof atlas

/** Every season's sprite sheet and ground, under the names they have in src/assets. */
const pictures = import.meta.glob<string>('../assets/*.png', { eager: true, query: '?url', import: 'default' })

/** The generator draws front, back and side; walking left is the side view mirrored. */
const views: Record<Facing, 'f' | 'b' | 's'> = { down: 'f', up: 'b', left: 's', right: 's' }
const walkFrames = [1, 0, 2, 0] as const
const walkFramesPerSecond = 7

const groundDepth = -2
const shadowDepth = -1
/** Above everything that stands on the map, whose depth is its y. */
const nightDepth = 10_000
const glowDepth = nightDepth + 1

/** How far each kind of light reaches, in map pixels. Firelight shows further than anything. */
const playerLight = 48
const windowLight = 38
const fireLight = 76
/** Middle of every window, from the middle of the foot of its building, as tools/art/generate.py draws them. */
const windows: Record<BuildingName, ReadonlyArray<readonly [x: number, y: number]>> = {
  hut: [[-25.5, -29], [25.5, -29]],
  house1: [[3.5, -15.5], [17.5, -15.5]],
  house2: [[-15.5, -15.5], [15.5, -15.5]],
  store_general: [[-18, -16.5], [18, -16.5]],
  store_hardware: [[-18, -16.5], [18, -16.5]]
}
/** How far above its foot a campfire burns. */
const flameHeight = 6
/** A window lights the ground below it. */
const windowFall = 8
/** As many as tools/art/generate.py draws. */
const flameFrames = 3
const flameFramesPerSecond = 6

/** Where the flames and the lit windows of a map are. */
function shining (map: GameMap) {
  return {
    flames: map.fires.map(({ x, y }) => ({ x, y: y - flameHeight })),
    panes: map.buildings.flatMap(({ name, x, y, width, height }) =>
      windows[name].map(([dx, dy]) => ({ x: x + width / 2 + dx, y: y + height + dy })))
  }
}

/** Draws the map and the character, and lets time pass with every frame. */
export class WorldScene extends Phaser.Scene {
  readonly #session: Session
  readonly #movement: () => Movement
  #player!: Phaser.GameObjects.Image
  #playerShadow!: Phaser.GameObjects.Ellipse
  #walked = 0
  #season!: Season
  #ground!: Phaser.GameObjects.Image
  /** Everything drawn from the sprite sheet that keeps its frame through the year. */
  readonly #scenery: Phaser.GameObjects.Image[] = []
  readonly #flames: Phaser.GameObjects.Image[] = []
  readonly #glows: Phaser.GameObjects.Image[] = []
  #night!: Night
  #seconds = 0

  constructor (session: Session, movement: () => Movement) {
    super('world')
    this.#session = session
    this.#movement = movement
  }

  preload (): void {
    for (const [path, url] of Object.entries(pictures)) this.load.image(path.slice('../assets/'.length, -'.png'.length), url)
  }

  create (): void {
    this.#season = calendar(this.#session.state).season
    for (const season of seasons) {
      const sheet = this.textures.get(season)
      for (const [name, [x, y, width, height]] of Object.entries(atlas)) sheet.add(name, 0, x!, y!, width!, height!)
    }

    // Shadows of everything that never moves are part of the ground image.
    const map = maps[this.#session.state.map]
    this.#ground = this.add.image(0, 0, `${this.#season}_ground`).setOrigin(0).setDepth(groundDepth)
    const scenery = [
      ...map.props.map(({ name, x, y }) => this.#stand(name, x, y)),
      ...map.bushes.map(({ x, y }) => this.#stand('bush', x, y)),
      ...map.signs.map(({ x, y }) => this.#stand('signpost', x, y)),
      ...map.buildings.map(({ name, x, y, width, height }) => this.#stand(name, x + width / 2, y + height))
    ]
    this.#scenery.push(...scenery)
    for (const { x, y } of map.fires) this.#flames.push(this.#stand('campfire0', x, y))

    const { x, y } = this.#session.state.player
    this.#playerShadow = this.add.ellipse(x, y - 1, 14, 6, 0x1e1630, 0.26).setDepth(shadowDepth)
    this.#player = this.#stand('player_f0', x, y)
    this.cameras.main.setBounds(0, 0, map.width, map.height).startFollow(this.#player, true, 0.12, 0.12)

    this.#night = new Night(this, nightDepth)
    this.#makeGlowTexture()
    const { flames, panes } = shining(map)
    for (const { x, y } of flames) this.#glows.push(this.#glow(x, y, 34))
    for (const { x, y } of panes) this.#glows.push(this.#glow(x, y, 15))
  }

  override update (_time: number, milliseconds: number): void {
    const seconds = milliseconds / 1000
    this.#session.advance(this.#movement(), seconds)

    const state = this.#session.state
    const { season, darkness } = calendar(state)
    if (season !== this.#season) this.#dress(season)

    const { x, y, facing, walking } = state.player
    if (!walking) this.#walked = 0
    else if (this.#session.running) this.#walked += seconds
    const frame = walking ? walkFrames[Math.floor(this.#walked * walkFramesPerSecond) % walkFrames.length]! : 0
    this.#player.setPosition(x, y).setDepth(y).setFrame(`player_${views[facing]}${frame}`).setFlipX(facing === 'left')
    this.#playerShadow.setPosition(x, y - 1)

    // The fire burns only while the game runs.
    if (this.#session.running) this.#seconds += seconds
    const flame = Math.floor(this.#seconds * flameFramesPerSecond) % flameFrames
    for (const image of this.#flames) image.setFrame(`campfire${flame}`)
    this.#light(darkness, flame)
  }

  #light (darkness: number, flame: number): void {
    const { player, map } = this.#session.state
    const { flames, panes } = shining(maps[map])
    const lights: Light[] = [
      { x: player.x, y: player.y - 12, radius: playerLight },
      ...flames.map(({ x, y }) => ({ x, y, radius: fireLight + flame * 2 })),
      ...panes.map(({ x, y }) => ({ x, y: y + windowFall, radius: windowLight }))
    ]
    this.#night.paint(darkness, lights)
    for (const glow of this.#glows) glow.setAlpha(darkness * (0.55 + flame * 0.03)).setVisible(darkness > 0)
  }

  /** Changes everything to the colours of another season. */
  #dress (season: Season): void {
    this.#season = season
    this.#ground.setTexture(`${season}_ground`)
    for (const image of [...this.#scenery, ...this.#flames, this.#player]) image.setTexture(season, image.frame.name)
  }

  /** A warm round shine, added on top of the darkness. */
  #makeGlowTexture (): void {
    const texture = this.textures.createCanvas('glow', 64, 64)!
    const gradient = texture.context.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(255, 184, 82, 0.85)')
    gradient.addColorStop(0.4, 'rgba(232, 128, 48, 0.35)')
    gradient.addColorStop(1, 'rgba(232, 128, 48, 0)')
    texture.context.fillStyle = gradient
    texture.context.fillRect(0, 0, 64, 64)
    texture.refresh()
  }

  #glow (x: number, y: number, radius: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'glow').setDisplaySize(radius * 2, radius * 2)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(glowDepth)
  }

  /** Puts a sprite with its feet on a point. Whatever stands further down the map is drawn in front. */
  #stand (sprite: Sprite, x: number, y: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, this.#season, sprite).setOrigin(0.5, 1).setDepth(y)
  }
}
