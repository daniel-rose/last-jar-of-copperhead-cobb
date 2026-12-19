import Phaser from 'phaser'
import { calendar, type GameEvent, type GameState } from '../rules'
import { pickLanguage, translate, type TextKey } from '../text'
import { MovementInput } from './movement'
import { Session } from './session'
import './style.css'
import { WorldScene } from './world-scene'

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
function say (key: TextKey, seconds: number): void {
  message.textContent = text(key)
  messageSeconds = seconds
}
/** Messages stay while the game is stopped, so nobody misses one behind a sheet. */
function ageMessage (seconds: number): void {
  if (!session.running || messageSeconds <= 0) return
  messageSeconds -= seconds
  if (messageSeconds <= 0) message.textContent = ''
}

function describe (event: GameEvent): TextKey {
  switch (event.type) {
    case 'rummaged': return `rummaged.${event.found}`
    case 'sign': return `sign.${event.sign}` as TextKey // tests/text.test.ts checks that every sign has one
    case 'rested': return 'rested'
  }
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

const session = new Session(crypto.getRandomValues(new Uint32Array(1))[0]!, event => say(describe(event), event.type === 'sign' ? 5 : 4))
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
  scene: new WorldScene(session, () => movement.current)
})

// ---- the action button, which always shows the one thing worth doing

const actionButton = element('action') as HTMLButtonElement
function showAction (): void {
  const todo = session.todo
  const label = text(todo ? `action.${todo.type}` : 'action.none')
  if (actionButton.textContent !== label) actionButton.textContent = label
  actionButton.disabled = !todo
}
onPress(actionButton, () => session.doSuggested())

// ---- the clock

const time = element('time')
const date = element('date')
const clock = element('clock')
function showClock (): void {
  const now = calendar(session.state)
  // Ten-minute steps: the last digit would only flicker.
  const hour = `${String(now.hour).padStart(2, '0')}:${String(now.minute - now.minute % 10).padStart(2, '0')}`
  const day = text('clock.date').replace('{season}', text(`season.${now.season}`)).replace('{day}', String(now.day))
  if (time.textContent !== hour) time.textContent = hour
  if (date.textContent !== day) date.textContent = day
  clock.classList.toggle('dark', now.darkness >= 0.5)
}

// ---- where the player is, and the way back

const areaName = element('area')
const homeward = element('homeward')
const homeArrow = element('home-arrow')
function showPlace (): void {
  const name = text(`place.${session.area}`)
  if (areaName.textContent !== name) areaName.textContent = name
  const way = session.wayHome
  homeward.hidden = !way
  if (way) homeArrow.style.transform = `rotate(${Math.atan2(way.y, way.x)}rad)`
}

game.events.on(Phaser.Core.Events.POST_STEP, (_time: number, milliseconds: number) => {
  showAction()
  showPlace()
  showClock()
  ageMessage(milliseconds / 1000)
})

// ---- menus, which stop the clock

const sheets = { paused: element('paused'), resting: element('resting') }
type Menu = keyof typeof sheets
let menu: Menu | null = null
/** Opens one menu, or closes whichever is open. */
function openMenu (next: Menu | null): void {
  menu = next
  session.paused = next !== null
  for (const [name, sheet] of Object.entries(sheets)) sheet.hidden = name !== next
  movement.release()
  if (next) sheets[next].querySelector('button')!.focus()
  else (document.activeElement as HTMLElement | null)?.blur()
}
onPress(element('pause'), () => openMenu('paused'))
onPress(element('rest'), () => openMenu('resting'))
element('resume').addEventListener('click', () => openMenu(null))
element('stay-up').addEventListener('click', () => openMenu(null))
for (const button of sheets.resting.querySelectorAll<HTMLElement>('[data-until]')) {
  button.addEventListener('click', () => {
    openMenu(null)
    session.do({ type: 'rest', until: Number(button.dataset.until) })
  })
}
addEventListener('blur', () => openMenu('paused'))
document.addEventListener('visibilitychange', () => { if (document.hidden) openMenu('paused') })

addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.code === 'KeyP' || event.code === 'Escape') openMenu(menu ? null : 'paused')
  else if (event.code === 'KeyR' && !menu) openMenu('resting')
  else if (event.code === 'Space' && !menu) {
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

if (document.hidden) openMenu('paused')
say(touch.matches ? 'hint.touch' : 'hint.keyboard', 8)

// ---- playing offline

// Only the built game has a service worker, and browsers offer them only on secure addresses.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('The game cannot be kept for playing offline.', error))
}
