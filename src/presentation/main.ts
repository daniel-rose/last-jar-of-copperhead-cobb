import Phaser from 'phaser'
import type { GameEvent, GameState } from '../rules'
import { pickLanguage, translate, type TextKey } from '../text'
import { Dilution } from './dilution'
import { Hud } from './hud'
import { MovementInput } from './movement'
import { Session } from './session'
import './style.css'
import { WoodsScene } from './woods-scene'

declare global {
  interface Window {
    /** Lets browser tests and playtests read the game. The state is data only; changing it has no effect. */
    readGame: () => GameState
  }
}

const language = pickLanguage(navigator.languages)
const text = (key: TextKey): string => translate(language, key)
const element = (id: string): HTMLElement => document.getElementById(id)!

document.documentElement.lang = language
document.title = text('title')
for (const node of document.querySelectorAll<HTMLElement>('[data-text]')) node.textContent = text(node.dataset.text as TextKey)
for (const node of document.querySelectorAll<HTMLElement>('[data-label]')) node.ariaLabel = text(node.dataset.label as TextKey)

// ---- messages

const message = element('message')
let messageSeconds = 0
function say (key: TextKey, seconds: number, values: Record<string, number> = {}): void {
  message.textContent = text(key).replace(/\{(\w+)\}/g, (_, name: string) => `${values[name]}`)
  messageSeconds = seconds
}
/** Messages stay while the game is stopped, so nobody misses one behind a sheet. */
function ageMessage (seconds: number): void {
  if (!session.running || messageSeconds <= 0) return
  messageSeconds -= seconds
  if (messageSeconds <= 0) message.textContent = ''
}

// ---- buttons

/** Reacts as soon as a finger lands; a click would not come while another finger holds the stick. */
function onPress (button: HTMLElement, action: () => void): void {
  button.addEventListener('pointerdown', action)
  button.addEventListener('mousedown', event => event.preventDefault()) // keeps the focus where it is
  button.addEventListener('click', event => {
    if (event.detail === 0) action() // pressed by keyboard or screen reader, without a pointer
  })
}

// ---- the game

const session = new Session(crypto.getRandomValues(new Uint32Array(1))[0]!)
/** What is worth a message. Feeding, damping and wood show on screen anyway, and must not hide an announcement. */
session.listen((event: GameEvent) => {
  switch (event.type) {
    case 'rummaged': return say(`rummaged.${event.found}`, 4)
    case 'lit': return say('run.lit', 6)
    case 'foreshotsThrough': return say('run.foreshotsThrough', 8)
    case 'tailsBegun': return say('run.tailsBegun', 8)
    case 'poured': return say('run.poured', 4)
    case 'potEmpty': return say('run.potEmpty', 8)
    case 'bottled': return say(event.jars ? 'run.bottled' : 'run.nothingBottled', 10, { jars: event.jars, quality: event.quality })
  }
})
const movement = new MovementInput(element('stick'))
window.readGame = () => structuredClone(session.state)

const game = new Phaser.Game({
  type: Phaser.AUTO,
  banner: false,
  pixelArt: true,
  backgroundColor: '#172827',
  scale: { parent: 'world', mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH, width: 320, height: 180 },
  input: { keyboard: false, mouse: false, touch: false }, // the HTML controls on top do this
  audio: { noAudio: true },
  scene: new WoodsScene(session, () => movement.current)
})

// ---- the action button, which always shows the one thing worth doing

const actionButton = element('action') as HTMLButtonElement
function showAction (): void {
  const todo = session.todo
  const label = text(todo ? `action.${todo.type}` : 'action.none')
  if (actionButton.textContent !== label) actionButton.textContent = label
  actionButton.disabled = !todo || todo.type === 'goToStill' || todo.type === 'fetchWood' // only advice
}
onPress(actionButton, () => session.doSuggested())

const hud = new Hud()
const dilution = new Dilution(session)

game.events.on(Phaser.Core.Events.POST_STEP, (_time: number, milliseconds: number) => {
  showAction()
  hud.show(session.state)
  if (dilution.update()) movement.release()
  ageMessage(milliseconds / 1000)
})

// ---- pausing

const pauseSheet = element('paused')
function setPaused (paused: boolean): void {
  session.paused = paused
  pauseSheet.hidden = !paused
  movement.release()
  if (paused) element('resume').focus()
  else if (dilution.open) dilution.focus()
  else (document.activeElement as HTMLElement | null)?.blur()
}
onPress(element('pause'), () => setPaused(true))
element('resume').addEventListener('click', () => setPaused(false))
addEventListener('blur', () => setPaused(true))
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true) })

addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.code === 'KeyP' || event.code === 'Escape') setPaused(!session.paused)
  else if (event.code === 'Space' && !session.paused && !dilution.open) {
    event.preventDefault() // otherwise it would also press whichever button has the focus
    session.doSuggested()
  }
})

// ---- phones and tablets

const touch = matchMedia('(pointer: coarse)')
const upright = matchMedia('(pointer: coarse) and (orientation: portrait)')
function fitDevice (): void {
  document.body.classList.toggle('touch', touch.matches)
  session.upright = upright.matches
  element('rotate').hidden = !upright.matches
  movement.release()
}
touch.addEventListener('change', fitDevice)
upright.addEventListener('change', fitDevice)
fitDevice()

if (document.hidden) setPaused(true)
say(touch.matches ? 'hint.touch' : 'hint.keyboard', 8)
