import { act, advance, newGame, suggest, type Action, type GameEvent, type GameState, type Movement } from '../rules'

/** After a hiccup the game carries on from where it was instead of catching up. */
const longestFrame = 0.1

/** The game being played: the current state, and whether time may pass. */
export class Session {
  #state: GameState
  #paused = false
  #upright = false
  readonly #onEvent: (event: GameEvent) => void

  constructor (seed: number, onEvent: (event: GameEvent) => void) {
    this.#state = newGame({ seed })
    this.#onEvent = onEvent
  }

  get state (): GameState { return this.#state }
  get todo (): Action | null { return suggest(this.#state) }

  /** Paused until the player says otherwise. */
  get paused (): boolean { return this.#paused }
  set paused (paused: boolean) { this.#paused = paused }

  /** A phone held upright stops the game for as long as it is held that way. */
  get upright (): boolean { return this.#upright }
  set upright (upright: boolean) { this.#upright = upright }

  get running (): boolean { return !this.#paused && !this.#upright }

  advance (movement: Movement, seconds: number): void {
    if (this.running) this.#take(advance(this.#state, movement, Math.min(seconds, longestFrame)))
  }

  /** Does what the action button offers. */
  doSuggested (): void {
    const todo = this.todo
    if (this.running && todo) this.#take(act(this.#state, todo))
  }

  #take ({ state, events }: ReturnType<typeof act>): void {
    this.#state = state
    events.forEach(this.#onEvent)
  }
}
