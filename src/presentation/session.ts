import { act, advance, areaAt, newGame, suggest, wayHome, type Action, type AreaName, type GameEvent, type GameState, type Movement, type Suggestion } from '../rules'

/** After a hiccup the game carries on from where it was instead of catching up. */
const longestFrame = 0.1

/** The game being played: the current state, and whether time may pass. */
export class Session {
  /** Paused until the player says otherwise. */
  paused = false
  /** A phone held upright stops the game for as long as it is held that way. */
  upright = false
  #state: GameState
  readonly #listeners: Array<(event: GameEvent) => void> = []

  constructor (seed: number) {
    this.#state = newGame({ seed })
  }

  get state (): GameState { return this.#state }
  get todo (): Suggestion | null { return suggest(this.#state) }
  get area (): AreaName { return areaAt(this.#state) }
  get wayHome (): Movement | null { return wayHome(this.#state) }

  /** Whether a dialog of the game itself is open, which stops the time. */
  get deciding (): boolean { return this.#state.run.phase === 'diluting' }
  /** Whether neither the player nor the phone has stopped the game. */
  get running (): boolean { return !this.paused && !this.upright }

  listen (listener: (event: GameEvent) => void): void {
    this.#listeners.push(listener)
  }

  advance (movement: Movement, seconds: number): void {
    if (this.running && !this.deciding) this.#take(advance(this.#state, movement, Math.min(seconds, longestFrame)))
  }

  /** Does what the action button offers. */
  doSuggested (): void {
    const todo = this.todo
    if (this.running && todo) this.#take(act(this.#state, todo))
  }

  do (action: Action): void {
    if (this.running) this.#take(act(this.#state, action))
  }

  #take ({ state, events }: ReturnType<typeof act>): void {
    this.#state = state
    for (const event of events) for (const listener of this.#listeners) listener(event)
  }
}
