import Phaser from 'phaser'
import animations from '../assets/animations.json'
import atlas from '../assets/atlas.json'
import { maps, type BuildingName, type GameMap } from '../maps'
import { calendar, filledJars, seasons, type Facing, type GameState, type Movement, type Season } from '../rules'
import { Night, type Light } from './night'
import type { Session } from './session'

type Sprite = keyof typeof atlas

/** Every season's sprite sheet and ground, under the names they have in src/assets. */
const pictures = import.meta.glob<string>('../assets/*.png', { eager: true, query: '?url', import: 'default' })

/** The generator draws front, back and side; walking left is the side view mirrored. */
const views: Record<Facing, 'f' | 'b' | 's'> = { down: 'f', up: 'b', left: 's', right: 's' }
const walkFrames = [1, 0, 2, 0] as const
const walkFramesPerSecond = 7

/** Where things are on the Still's picture, seen from the middle of its foot. */
const firebox = { x: -25, y: -4 }
const spout = { x: 48, y: 12 }
const potTop = { x: -25, y: -52 }
const logPile = { x: -60, y: 2 }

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
  /** Seconds since a log went on the fire, while that is still being shown. */
  #feeding: number | null = null
  #burnedFor = 0
  #logPile!: Phaser.GameObjects.Image
  #woodSpots: Phaser.GameObjects.Image[] = []
  #fire!: Phaser.GameObjects.Graphics
  #fireGlow!: Phaser.GameObjects.Image
  #jars!: Phaser.GameObjects.Graphics
  #smoke!: Phaser.GameObjects.Graphics
  #puffs: Array<{ x: number, y: number, age: number, size: number }> = []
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
    session.listen(event => {
      if (event.type === 'lit' || event.type === 'fed') this.#feeding = 0
    })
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
    const { still } = map
    this.add.ellipse(still.x, still.y - 1, 90, 6, 0x1e1630, 0.26).setDepth(shadowDepth)
    this.#logPile = this.#stand('logs', still.x + logPile.x, still.y + logPile.y)
    this.#woodSpots = map.wood.map(({ x, y }) => this.#stand('logs', x, y).setScale(0.5))
    this.#scenery.push(this.#stand('still', still.x, still.y), this.#logPile, ...this.#woodSpots)
    this.#fire = this.add.graphics().setDepth(still.y + 0.5)
    // In front of whatever grows beside the plank, so that the jars stay countable.
    this.#jars = this.add.graphics().setDepth(still.y + spout.y + 12)
    this.#smoke = this.add.graphics().setDepth(nightDepth - 1)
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
    this.#fireGlow = this.#glow(still.x + firebox.x, still.y + firebox.y - flameHeight, 30)
  }

  override update (_time: number, milliseconds: number): void {
    const seconds = milliseconds / 1000
    this.#session.advance(this.#movement(), seconds)

    const state = this.#session.state
    const { season, darkness } = calendar(state)
    if (season !== this.#season) this.#dress(season)

    const passed = this.#session.running && !this.#session.deciding ? seconds : 0
    this.#showPlayer(state, passed)
    this.#showStill(state, passed)

    // The fire burns only while the game runs.
    if (this.#session.running) this.#seconds += seconds
    const flame = Math.floor(this.#seconds * flameFramesPerSecond) % flameFrames
    for (const image of this.#flames) image.setFrame(`campfire${flame}`)
    this.#light(darkness, flame)
  }

  #showPlayer ({ player, carry, map }: GameState, passed: number): void {
    const { x, y, facing, walking } = player
    this.#walked = walking ? this.#walked + passed : 0
    if (this.#feeding !== null) this.#feeding += passed
    const feed = animations.player_feed_s
    if (walking || (this.#feeding ?? 0) * feed.fps >= feed.frames.length) this.#feeding = null

    let frame: string
    let mirrored = facing === 'left'
    if (this.#feeding !== null) {
      frame = feed.frames[Math.floor(this.#feeding * feed.fps)]!
      mirrored = x > maps[map].still.x + firebox.x // the drawing pushes the log to the right
    } else if (carry) {
      const load = animations[`player_carry_${views[facing]}`]
      frame = load.frames[Math.floor(this.#walked * load.fps) % load.frames.length]!
    } else {
      const step = walking ? walkFrames[Math.floor(this.#walked * walkFramesPerSecond) % walkFrames.length]! : 0
      frame = `player_${views[facing]}${step}`
    }
    // The frames differ in size; the origin is relative, so it has to be applied anew.
    this.#player.setPosition(x, y).setDepth(y).setFrame(frame).setOrigin(0.5, 1).setFlipX(mirrored)
    this.#playerShadow.setPosition(x, y - 1)
  }

  #showStill (state: GameState, passed: number): void {
    const { map, run, pile, woodRegrows } = state
    const { x: stillX, y: stillY } = maps[map].still
    this.#logPile.setVisible(pile > 0)
    this.#woodSpots.forEach((spot, i) => spot.setVisible(woodRegrows[i] === 0))
    const burning = run.phase === 'burning'
    this.#burnedFor += passed

    const fire = this.#fire.clear()
    if (burning && run.fuel > 1) {
      for (let i = -5; i <= 5; i++) {
        const flicker = Math.sin(this.#burnedFor * 11 + i * 2.1) * 1.6
        const height = Math.max(1, Math.round(1 + run.fuel / 13 - Math.abs(i) * 0.7 + flicker))
        const x = stillX + firebox.x + i
        const bottom = stillY + firebox.y
        fire.fillStyle(0xc4502c).fillRect(x, bottom - height, 1, height)
        fire.fillStyle(0xffc65c).fillRect(x, bottom - Math.ceil(height / 2), 1, Math.ceil(height / 2))
      }
    }

    if (burning && run.smoke > 0.02 && Math.random() < passed * (1 + run.smoke * 16)) {
      this.#puffs.push({ x: stillX + potTop.x, y: stillY + potTop.y, age: 0, size: 1 + run.smoke * 2.5 })
    }
    this.#puffs = this.#puffs.filter(puff => (puff.age += passed) < 3.4)
    const smoke = this.#smoke.clear()
    for (const puff of this.#puffs) {
      puff.y -= passed * 15
      puff.x += passed * (4 + puff.age * 4)
      const radius = Math.round(puff.size * (1 + puff.age))
      const [x, y] = [Math.round(puff.x), Math.round(puff.y)]
      smoke.fillStyle(0xdedacd, 0.55 * (1 - puff.age / 3.4))
      smoke.fillRect(x - radius, y - radius + 1, radius * 2, radius * 2 - 2).fillRect(x - radius + 1, y - radius, radius * 2 - 2, radius * 2)
    }

    // Jars stand in rows of six on a plank beside the spout; more rows pile up behind.
    const count = filledJars(state)
    const [left, bottom] = [stillX + spout.x, stillY + spout.y]
    const jars = this.#jars.clear()
    const tainted = burning && run.jar.foreshots > 0
    for (let i = count - 1; i >= 0; i--) {
      const x = left + (i % 6) * 5
      const y = bottom - 11 - Math.floor(i / 6) * 6
      jars.fillStyle(0x2b1d2a).fillRect(x - 1, y - 1, 6, 9)
      jars.fillStyle(tainted ? 0xc9b36a : 0xeef3e4).fillRect(x, y + 1, 4, 6)
      jars.fillStyle(0x66707a).fillRect(x, y, 4, 1)
    }
    jars.fillStyle(0x2b1d2a).fillRect(left - 3, bottom - 5, 36, 6)
    jars.fillStyle(0xa67649).fillRect(left - 2, bottom - 4, 34, 3)
    jars.fillStyle(0x5c3c2e).fillRect(left - 2, bottom - 1, 34, 1)
  }

  #light (darkness: number, flame: number): void {
    const { player, map, run } = this.#session.state
    const { still } = maps[map]
    const burning = run.phase === 'burning' && run.fuel > 1
    const { flames, panes } = shining(maps[map])
    const lights: Light[] = [
      { x: player.x, y: player.y - 12, radius: playerLight },
      ...flames.map(({ x, y }) => ({ x, y, radius: fireLight + flame * 2 })),
      ...panes.map(({ x, y }) => ({ x, y: y + windowFall, radius: windowLight })),
      ...(burning ? [{ x: still.x + firebox.x, y: still.y + firebox.y, radius: fireLight }] : [])
    ]
    this.#night.paint(darkness, lights)
    for (const glow of this.#glows) glow.setAlpha(darkness * (0.55 + flame * 0.03)).setVisible(darkness > 0)
    this.#fireGlow.setAlpha(darkness * (0.55 + flame * 0.03)).setVisible(burning && darkness > 0)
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
