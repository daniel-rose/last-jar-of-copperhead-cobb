import Phaser from 'phaser'

/** Something that pushes the dark back, in map pixels. */
export interface Light { readonly x: number, readonly y: number, readonly radius: number }

/** The darkness is painted this much smaller than the map: soft edges need no more, and phones thank us. */
const scale = 0.5
/** How far the painting reaches beyond the screen, so that the camera never gets ahead of it. */
const margin = 32
const nightColour = '18, 14, 42'
/** How much the deepest night hides. The ground stays faintly visible. */
const deepest = 0.82

/** The darkness over what the camera sees, with a hole around every light. */
export class Night {
  readonly #camera: Phaser.Cameras.Scene2D.Camera
  readonly #texture: Phaser.Textures.CanvasTexture
  readonly #image: Phaser.GameObjects.Image
  #painted = ''

  constructor (scene: Phaser.Scene, depth: number) {
    this.#camera = scene.cameras.main
    this.#texture = scene.textures.createCanvas('night', 1, 1)!
    this.#image = scene.add.image(0, 0, 'night').setOrigin(0).setScale(1 / scale).setDepth(depth)
  }

  paint (darkness: number, lights: readonly Light[]): void {
    this.#image.setVisible(darkness > 0)
    if (darkness === 0) return

    const view = this.#camera.worldView
    // Whole painted pixels, so that the soft edges do not shimmer while walking.
    const left = Math.floor((view.x - margin) * scale) / scale
    const top = Math.floor((view.y - margin) * scale) / scale
    const width = Math.ceil((this.#camera.width + 2 * margin) * scale)
    const height = Math.ceil((this.#camera.height + 2 * margin) * scale)
    this.#image.setPosition(left, top)

    const places = lights.map(({ x, y, radius }) => [x - left, y - top, radius].map(n => Math.round(n * scale)))
    const painting = JSON.stringify([Math.round(darkness * 100), width, height, places])
    if (painting === this.#painted) return
    this.#painted = painting

    if (width !== this.#texture.width || height !== this.#texture.height) {
      this.#texture.setSize(width, height)
      this.#image.setSizeToFrame()
    }
    const context = this.#texture.context
    context.globalCompositeOperation = 'source-over'
    context.clearRect(0, 0, width, height)
    context.fillStyle = `rgba(${nightColour}, ${darkness * deepest})`
    context.fillRect(0, 0, width, height)
    context.globalCompositeOperation = 'destination-out'
    for (const [x, y, radius] of places) {
      if (x! + radius! < 0 || y! + radius! < 0 || x! - radius! > width || y! - radius! > height) continue
      const glow = context.createRadialGradient(x!, y!, 0, x!, y!, radius!)
      glow.addColorStop(0, 'rgba(0, 0, 0, 1)')
      glow.addColorStop(0.45, 'rgba(0, 0, 0, 0.85)')
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      context.fillStyle = glow
      context.fillRect(x! - radius!, y! - radius!, radius! * 2, radius! * 2)
    }
    this.#texture.refresh()
  }
}
