import Phaser from 'phaser'
import animations from '../assets/animations.json'
import atlas from '../assets/atlas.json'
import groundUrl from '../assets/autumn_ground.png'
import sheetUrl from '../assets/autumn.png'
import { maps } from '../maps'
import { filledJars, type Facing, type GameState, type Movement } from '../rules'
import type { Session } from './session'

type Sprite = keyof typeof atlas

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

/** Draws the woods and the character, and lets time pass with every frame. */
export class WoodsScene extends Phaser.Scene {
  readonly #session: Session
  readonly #movement: () => Movement
  #player!: Phaser.GameObjects.Image
  #playerShadow!: Phaser.GameObjects.Ellipse
  #logPile!: Phaser.GameObjects.Image
  #woodSpots: Phaser.GameObjects.Image[] = []
  #fire!: Phaser.GameObjects.Graphics
  #jars!: Phaser.GameObjects.Graphics
  #smoke!: Phaser.GameObjects.Graphics
  #puffs: Array<{ x: number, y: number, age: number, size: number }> = []
  #walked = 0
  /** Seconds since a log went on the fire, while that is still being shown. */
  #feeding: number | null = null
  #burnedFor = 0

  constructor (session: Session, movement: () => Movement) {
    super('woods')
    this.#session = session
    this.#movement = movement
    session.listen(event => {
      if (event.type === 'lit' || event.type === 'fed') this.#feeding = 0
    })
  }

  preload (): void {
    this.load.image('sheet', sheetUrl)
    this.load.image('ground', groundUrl)
  }

  create (): void {
    const sheet = this.textures.get('sheet')
    for (const [name, [x, y, width, height]] of Object.entries(atlas)) sheet.add(name, 0, x!, y!, width!, height!)

    const map = maps[this.#session.state.area]
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(groundDepth)
    for (const [name, x, y] of map.props) this.#stand(name, x, y, atlas[name][2]! * 0.72)
    for (const [x, y] of map.bushes) this.#stand('bush', x, y, 20)

    const [stillX, stillY] = map.still
    this.#stand('still', stillX, stillY, 90)
    this.#logPile = this.add.image(stillX + logPile.x, stillY + logPile.y, 'sheet', 'logs').setOrigin(0.5, 1).setDepth(stillY + logPile.y)
    this.#woodSpots = map.wood.map(([x, y]) => this.add.image(x, y, 'sheet', 'logs').setOrigin(0.5, 1).setScale(0.5).setDepth(y))
    this.#fire = this.add.graphics().setDepth(stillY + 0.5)
    this.#jars = this.add.graphics().setDepth(stillY + spout.y + 12)
    this.#smoke = this.add.graphics().setDepth(map.height + 1)

    const { x, y } = this.#session.state.player
    const { image, shadow } = this.#stand('player_f0', x, y, 14)
    this.#player = image
    this.#playerShadow = shadow
    this.cameras.main.setBounds(0, 0, map.width, map.height).startFollow(image, true, 0.12, 0.12)
  }

  override update (_time: number, milliseconds: number): void {
    const seconds = milliseconds / 1000
    this.#session.advance(this.#movement(), seconds)
    const passed = this.#session.running && !this.#session.deciding ? seconds : 0
    const state = this.#session.state
    this.#showPlayer(state, passed)
    this.#showStill(state, passed)
  }

  #showPlayer ({ player, carry, area }: GameState, passed: number): void {
    const { x, y, facing, walking } = player
    this.#walked = walking ? this.#walked + passed : 0
    if (this.#feeding !== null) this.#feeding += passed
    const feed = animations.player_feed_s
    if (walking || (this.#feeding ?? 0) * feed.fps >= feed.frames.length) this.#feeding = null

    let frame: string
    let mirrored = facing === 'left'
    if (this.#feeding !== null) {
      frame = feed.frames[Math.floor(this.#feeding * feed.fps)]!
      mirrored = x > maps[area].still[0] + firebox.x // the drawing pushes the log to the right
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

  #showStill ({ area, run, pile, woodRegrows, stock }: GameState, passed: number): void {
    const [stillX, stillY] = maps[area].still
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
    const count = run.phase === 'spent' ? stock.reduce((sum, batch) => sum + batch.jars, 0) : filledJars(run)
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

  /** Puts a sprite with its feet on a point. Whatever stands further down the map is drawn in front. */
  #stand (sprite: Sprite, x: number, y: number, shadowWidth: number) {
    const shadow = this.add.ellipse(x, y - 1, shadowWidth, 6, 0x1e1630, 0.26).setDepth(shadowDepth)
    const image = this.add.image(x, y, 'sheet', sprite).setOrigin(0.5, 1).setDepth(y)
    return { image, shadow }
  }
}
