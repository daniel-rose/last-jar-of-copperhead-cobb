import type { Movement } from '../rules'

const keys: Record<string, Movement> = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 }
}

/** How far the stick's knob travels, and the part of that in which a resting thumb does nothing. */
const reach = 42
const deadZone = 0.15

/** Turns arrow keys, WASD and the on-screen stick into one movement. */
export class MovementInput {
  readonly #held = new Set<string>()
  readonly #knob: HTMLElement
  #stick: Movement = { x: 0, y: 0 }

  constructor (stick: HTMLElement) {
    this.#knob = stick.querySelector('i')!
    addEventListener('keydown', event => {
      if (!(event.code in keys) || event.ctrlKey || event.metaKey || event.altKey) return
      this.#held.add(event.code)
      event.preventDefault()
    })
    addEventListener('keyup', event => this.#held.delete(event.code))

    stick.addEventListener('pointerdown', event => {
      stick.setPointerCapture(event.pointerId)
      this.#push(stick, event)
    })
    stick.addEventListener('pointermove', event => {
      if (stick.hasPointerCapture(event.pointerId)) this.#push(stick, event)
    })
    stick.addEventListener('lostpointercapture', () => this.#moveStick(0, 0))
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
