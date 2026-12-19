import { previewBottling } from '../rules'
import type { Session } from './session'

const element = (id: string): HTMLElement => document.getElementById(id)!

/** The dialog after a Run: how much water to add, with what it does shown before anything is filled. */
export class Dilution {
  readonly #session: Session
  readonly #sheet = element('dilute')
  readonly #slider = element('water') as HTMLInputElement

  constructor (session: Session) {
    this.#session = session
    this.#slider.addEventListener('input', () => this.#preview())
    element('bottle').addEventListener('click', () => {
      session.do({ type: 'bottle', water: this.#water })
      this.update()
    })
  }

  get open (): boolean { return !this.#sheet.hidden }
  get #water (): number { return this.#slider.valueAsNumber / 100 }

  focus (): void { this.#slider.focus() }

  /** Opens and closes with the Run. Returns whether it has just opened. */
  update (): boolean {
    const wanted = this.#session.deciding
    if (wanted === this.open) return false
    this.#sheet.hidden = !wanted
    if (!wanted) return false
    this.#slider.value = '0'
    this.#preview()
    this.focus()
    return true
  }

  #preview (): void {
    const bottled = previewBottling(this.#session.state, this.#water)
    if (!bottled) return
    element('water-share').textContent = `${this.#slider.value} %`
    element('preview-jars').textContent = `${bottled.jars}`
    element('preview-quality').textContent = `${bottled.quality}`
  }
}
