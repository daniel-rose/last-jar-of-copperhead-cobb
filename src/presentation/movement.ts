import type { Movement } from '../rules'

const keys: Record<string, Movement> = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 }
}

/** How far the stick's knob travels in CSS pixels (see #stick in style.css), and the part of that in which a resting thumb does nothing. */
const reach = 42
const deadZone = 0.15

/** Turns arrow keys, WASD and the on-screen stick into one movement. */
export class MovementInput {
  readonly #held = new Set<string>()
  readonly #knob: HTMLElement
  #stick: Movement = { x: 0, y: 0 }
  #thumb: number | null = null

  constructor (stick: HTMLElement) {
    this.#knob = stick.querySelector('i')!
    addEventListener('keydown', event => {
      if (!(event.code in keys) || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLInputElement) return // the arrow keys move a slider there
      this.#held.add(event.code)
      event.preventDefault()
    })
    addEventListener('keyup', event => {
      // macOS reports no releases while Command is held, so a key let go meanwhile would stick.
      if (event.key === 'Meta') this.#held.clear()
      else this.#held.delete(event.code)
    })

    stick.addEventListener('pointerdown', event => {
      if (this.#thumb !== null) return // a second finger on the stick changes nothing
      this.#thumb = event.pointerId
      stick.setPointerCapture(event.pointerId)
      this.#push(stick, event)
    })
    stick.addEventListener('pointermove', event => {
      if (event.pointerId === this.#thumb) this.#push(stick, event)
    })
    stick.addEventListener('lostpointercapture', event => {
      if (event.pointerId === this.#thumb) this.#letGo()
    })
  }

  get current (): Movement {
    let x = 0
    let y = 0
    for (const code of this.#held) {
      x += keys[code]!.x
      y += keys[code]!.y
    }
    // Arrow and letter for the same direction may be held together.
    return x || y ? { x: Math.sign(x), y: Math.sign(y) } : this.#stick
  }

  /** Forgets everything held, for when the page stops hearing about releases. */
  release (): void {
    this.#held.clear()
    this.#letGo()
  }

  #letGo (): void {
    this.#thumb = null
    this.#moveStick(0, 0)
  }

  #push (stick: HTMLElement, event: PointerEvent): void {
    const box = stick.getBoundingClientRect()
    const x = (event.clientX - box.left - box.width / 2) / reach
    const y = (event.clientY - box.top - box.height / 2) / reach
    const length = Math.max(1, Math.hypot(x, y))
    this.#moveStick(x / length, y / length)
  }

  #moveStick (x: number, y: number): void {
    this.#stick = Math.hypot(x, y) < deadZone ? { x: 0, y: 0 } : { x, y }
    this.#knob.style.transform = `translate(${x * reach}px, ${y * reach}px)`
  }
}
