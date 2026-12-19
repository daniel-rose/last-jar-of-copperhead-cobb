import Phaser from 'phaser'
import atlas from '../assets/atlas.json'
import groundUrl from '../assets/autumn_ground.png'
import sheetUrl from '../assets/autumn.png'
import { maps } from '../maps'
import type { Facing, Movement } from '../rules'
import type { Session } from './session'

type Sprite = keyof typeof atlas

/** The generator draws front, back and side; walking left is the side view mirrored. */
const views: Record<Facing, 'f' | 'b' | 's'> = { down: 'f', up: 'b', left: 's', right: 's' }
const walkFrames = [1, 0, 2, 0] as const
const walkFramesPerSecond = 7

const groundDepth = -2
const shadowDepth = -1

/** Draws the woods and the character, and lets time pass with every frame. */
export class WoodsScene extends Phaser.Scene {
  readonly #session: Session
  readonly #movement: () => Movement
  #player!: Phaser.GameObjects.Image
  #playerShadow!: Phaser.GameObjects.Ellipse
  #walked = 0

  constructor (session: Session, movement: () => Movement) {
    super('woods')
    this.#session = session
    this.#movement = movement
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

    const { x, y } = this.#session.state.player
    const { image, shadow } = this.#stand('player_f0', x, y, 14)
    this.#player = image
    this.#playerShadow = shadow
    this.cameras.main.setBounds(0, 0, map.width, map.height).startFollow(image, true, 0.12, 0.12)
  }

  override update (_time: number, milliseconds: number): void {
    const seconds = milliseconds / 1000
    this.#session.advance(this.#movement(), seconds)

    const { x, y, facing, walking } = this.#session.state.player
    if (!walking) this.#walked = 0
    else if (this.#session.running) this.#walked += seconds
    const frame = walking ? walkFrames[Math.floor(this.#walked * walkFramesPerSecond) % walkFrames.length]! : 0
    this.#player.setPosition(x, y).setDepth(y).setFrame(`player_${views[facing]}${frame}`).setFlipX(facing === 'left')
    this.#playerShadow.setPosition(x, y - 1)
  }

  /** Puts a sprite with its feet on a point. Whatever stands further down the map is drawn in front. */
  #stand (sprite: Sprite, x: number, y: number, shadowWidth: number) {
    const shadow = this.add.ellipse(x, y - 1, shadowWidth, 6, 0x1e1630, 0.26).setDepth(shadowDepth)
    const image = this.add.image(x, y, 'sheet', sprite).setOrigin(0.5, 1).setDepth(y)
    return { image, shadow }
  }
}
