import Phaser from 'phaser'
import type { GameState } from '../rules'
import { pickLanguage, translate, type TextKey } from '../text'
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
let messageTimer = 0
function say (key: TextKey, seconds: number): void {
  message.textContent = text(key)
  clearTimeout(messageTimer)
  messageTimer = window.setTimeout(() => { message.textContent = '' }, seconds * 1000)
}

// ---- the game

const session = new Session(crypto.getRandomValues(new Uint32Array(1))[0]!, event => say(`${event.type}.${event.found}`, 4))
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
  actionButton.disabled = !todo
}
game.events.on(Phaser.Core.Events.POST_STEP, showAction)
actionButton.addEventListener('pointerdown', () => session.doSuggested())
actionButton.addEventListener('click', event => {
  if (event.detail === 0) session.doSuggested() // pressed by a screen reader or another tool without a pointer
})

// ---- pausing

const pauseSheet = element('paused')
function setPaused (paused: boolean): void {
  session.paused = paused
  pauseSheet.hidden = !paused
  movement.release()
  if (paused) element('resume').focus()
  else (document.activeElement as HTMLElement | null)?.blur()
}
element('pause').addEventListener('click', () => setPaused(true))
element('resume').addEventListener('click', () => setPaused(false))
addEventListener('blur', () => setPaused(true))
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true) })

addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.code === 'KeyP' || event.code === 'Escape') setPaused(!session.paused)
  else if (event.code === 'Space' && !session.paused) {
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
