// PROTOTYPE. Question: is tending a Run while dodging visitors fun, and is it smooth on a phone?
import Phaser from 'phaser'
import t, { lang } from './strings.js'
import { act, clearView, createRun, jars, result, stage, suggest, T, tick } from './logic.js'
import map from './map.json'
import atlas from './assets/atlas.json'
import sheetUrl from './assets/autumn.png'
import groundUrl from './assets/autumn_ground.png'

const $ = id => document.getElementById(id)
document.documentElement.lang = lang
let run = null; let paused = true
const input = { dx: 0, dy: 0, hold: false }; const keys = new Set(); const stick = { x: 0, y: 0 }
const walkFrame = time => [1, 0, 2, 0][Math.floor(time * 7) % 4]

const hash = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n) }
const images = await Promise.all([sheetUrl, groundUrl].map(src => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src })))

class Forest extends Phaser.Scene {
  constructor () { super('Forest') }
  create () {
    this.textures.addImage('sheet', images[0]); this.textures.addImage('ground', images[1])
    const tex = this.textures.get('sheet')
    for (const [name, [x, y, w, h]] of Object.entries(atlas)) tex.add(name, 0, x, y, w, h)
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10)
    this.shade = this.add.graphics().setDepth(-5); this.cones = this.add.graphics().setDepth(-4)
    this.front = this.add.graphics().setDepth(900); this.puffs = []
    for (const [n, x, y] of map.props) this.put(n, x, y)
    for (const [x, y] of map.bushes) this.put('bush', x, y)
    this.put('still', ...map.still)
    this.logs = this.put('logs', map.still[0] - 60, map.still[1] + 2); this.shelf = this.add.graphics().setDepth(map.still[1] + 12)
    this.partner = this.put('oldtimer_f0', ...map.partner)
    this.sticks = map.wood.map(([x, y]) => this.put('logs', x, y).setScale(0.5))
    this.bottle = this.add.graphics(); this.netGfx = this.add.graphics().setDepth(map.still[1] + 1); this.fire = this.add.graphics().setDepth(map.still[1] + 0.5)
    this.hero = this.put('player_f0', ...map.still); this.walkers = []
    this.cameras.main.setBounds(0, 0, map.width, map.height).startFollow(this.hero, true, 0.12, 0.12)
    this.sceneReady = true
  }
  put (frame, x, y) { return this.add.image(x, y, 'sheet', frame).setOrigin(0.5, 1).setDepth(y) }
  update (ms, delta) {
    const dt = Math.min(0.05, delta / 1000); const time = ms / 1000
    if (run && !paused) {
      const k = (...c) => c.some(x => keys.has(x))
      input.dx = k('arrowright', 'd') - k('arrowleft', 'a') || stick.x; input.dy = k('arrowdown', 's') - k('arrowup', 'w') || stick.y
      tick(run, dt, input); messages(); if (run.over) finish()
    }
    this.paint(time, paused ? 0 : dt); hud(this.game.loop.actualFps)
  }
  paint (time, dt) {
    const s = run; const [hx, hy] = map.still; const c = this.cones.clear(); const sh = this.shade.clear().fillStyle(0x1e1630, 0.26); const f = this.front.clear()
    for (const [n, x, y] of map.props) sh.fillEllipse(x + 2, y - 1, atlas[n][2] * 0.72, 7)
    for (const [x, y] of map.bushes) sh.fillEllipse(x + 1, y - 1, 20, 6)
    sh.fillEllipse(hx, hy - 1, 90, 9); sh.fillEllipse(map.partner[0], map.partner[1], 14, 5)
    if (!s) return
    const p = s.player
    this.hero.setPosition(p.x, p.y).setDepth(p.y).setFrame('player_' + p.dir + (p.moving ? walkFrame(time) : 0)).setFlipX(p.flip).setAlpha(p.hidden ? 0.55 : 1)
    sh.fillEllipse(p.x, p.y, 14, 5)
    if (p.cargo) f.fillStyle(0xb0453a).fillRect(p.x - 4, p.y - 40, 8, 12).fillStyle(0x2b1d2a).fillRect(p.x - 2, p.y - 42, 4, 2)
    for (let i = 0; i < s.carry; i++) f.fillStyle(0xa67649).fillRect(p.x - 7, p.y - 32 - i * 3, 14, 2).fillStyle(0x5c3c2e).fillRect(p.x - 7, p.y - 30 - i * 3, 14, 1)
    this.sticks.forEach((g, i) => g.setVisible(s.heat === 'wood' && s.wood[i].back <= 0)); this.logs.setVisible(s.heat === 'wood' && s.pile > 0)
    this.bottle.clear(); if (s.spareGas) { const [x, y] = map.cache; this.bottle.setDepth(y).fillStyle(0x2b1d2a).fillRect(x - 6, y - 17, 12, 18).fillStyle(0xb0453a).fillRect(x - 5, y - 14, 10, 14).fillStyle(0xe79a4c).fillRect(x - 4, y - 13, 2, 11).fillStyle(0x8b969a).fillRect(x - 2, y - 16, 4, 2) }
    while (this.walkers.length < s.npcs.length) this.walkers.push(this.put('hiker_f0', 0, 0))
    this.walkers.forEach((g, i) => {
      const n = s.npcs[i]; g.setVisible(!!n); if (!n) return
      g.setPosition(n.x, n.y).setDepth(n.y).setFrame(`${n.kind}_${n.dir}${n.moving ? walkFrame(time) : 0}`).setFlipX(n.flip); sh.fillEllipse(n.x, n.y, 14, 5)
      if (n.mode === 'walk' || n.mode === 'lured') {
        const range = s.net ? T.netRange : T.stillRange; const pts = [{ x: n.x, y: n.y }]
        for (let k = 0; k <= 14; k++) { const a = n.angle - T.fov + k * T.fov / 7; let r = range; while (r > 12 && !clearView(map, n.x, n.y, n.x + Math.cos(a) * (r + 6), n.y + Math.sin(a) * (r + 6))) r -= 8; pts.push({ x: n.x + Math.cos(a) * r, y: n.y + Math.sin(a) * r }) }
        c.fillStyle(n.notice > 0.02 ? 0xe0532f : 0xffe08a, n.notice > 0.02 ? 0.34 : 0.2).fillPoints(pts, true)
      }
      if (n.notice > 0.02 && n.mode !== 'flee') f.fillStyle(0x2b1d2a).fillRect(n.x - 9, n.y - 37, 18, 5).fillStyle(0xe0532f).fillRect(n.x - 8, n.y - 36, Math.round(16 * n.notice), 3)
      if (n.mode === 'flee') f.fillStyle(0x2b1d2a).fillRect(n.x - 3, n.y - 43, 6, 13).fillStyle(0xffd978).fillRect(n.x - 1, n.y - 42, 2, 7).fillRect(n.x - 1, n.y - 33, 2, 2)
    })
    const hot = s.heat === 'gas' ? (s.gas > 0 ? s.gasLevel * 20 : 0) : s.fuel; const g = this.fire.clear()
    if (hot > 1) for (let i = -5; i < 6; i++) {
      const h = Math.max(1, Math.round(1 + hot / 13 - Math.abs(i) * 0.7 + Math.sin(time * 11 + i * 2.1) * 1.6)); const gas = s.heat === 'gas'
      g.fillStyle(gas ? 0x3c6474 : 0xc4502c).fillRect(hx - 25 + i, hy - 4 - h, 1, h).fillStyle(gas ? 0x9fc4b8 : 0xffc65c).fillRect(hx - 25 + i, hy - 4 - Math.ceil(h / 2), 1, Math.ceil(h / 2))
    }
    const sx = hx + 48; const sy = hy + 12; const full = jars(s); const bad = s.jar.foreshots > 0.002; const q = this.shelf.clear()
    for (let i = 0; i < full; i++) { const x = sx + (i % 6) * 5; const y = sy - 11 - Math.floor(i / 6) * 8; q.fillStyle(0x2b1d2a).fillRect(x - 1, y - 1, 6, 9).fillStyle(bad && stage(s) === 'foreshots' ? 0xc9b36a : 0xeef3e4).fillRect(x, y + 1, 4, 6).fillStyle(0x66707a).fillRect(x, y, 4, 1) }
    q.fillStyle(0x2b1d2a).fillRect(sx - 3, sy - 5, 36, 6).fillStyle(0xa67649).fillRect(sx - 2, sy - 4, 34, 3).fillStyle(0x5c3c2e).fillRect(sx - 2, sy - 1, 34, 1)
    const cam = this.cameras.main; const v = cam.worldView
    for (const n of s.npcs) if (n.mode !== 'bribed' && !v.contains(n.x, n.y - 12)) { const x = Phaser.Math.Clamp(n.x, v.x + 9, v.right - 9); const y = Phaser.Math.Clamp(n.y - 12, v.y + 9, v.bottom - 9); const a = Math.atan2(n.y - 12 - y, n.x - x); const tri = k => [x + Math.cos(a) * k, y + Math.sin(a) * k, x + Math.cos(a + 2.4) * k, y + Math.sin(a + 2.4) * k, x + Math.cos(a - 2.4) * k, y + Math.sin(a - 2.4) * k]; f.fillStyle(0x2b1d2a).fillTriangle(...tri(8)).fillStyle(n.mode === 'flee' ? 0xe0532f : 0xffd978).fillTriangle(...tri(5)) }
    const net = this.netGfx.clear(); if (s.net) for (let y = -57; y < 3; y += 3) for (let x = -48; x < 45; x += 3) { const q = hash(x >> 2, y >> 2); if (Math.hypot(x / 50, (y + 20) / 42) < 1 && hash(y, x) > 0.1) net.fillStyle([0x5c6142, 0x434830, 0x78703e, 0x5c6142, 0xbd6230][Math.floor(q * 4.5)], 1).fillRect(hx + x, hy + y, 3, 3) }
    if (dt && Math.random() < dt * (1 + s.smoke * 16) && s.smoke > 0.02) this.puffs.push({ x: hx - 40, y: hy - 30, a: 0, size: 1 + s.smoke * 2.5 })
    this.puffs = this.puffs.filter(q => (q.a += dt) < 3.4)
    for (const q of this.puffs) { q.y -= dt * 15; q.x += dt * (4 + q.a * 4); const r = Math.round(q.size + q.a * q.size); f.fillStyle(0xdedacd, 0.55 * (1 - q.a / 3.4)).fillRect(Math.round(q.x) - r, Math.round(q.y) - r + 1, r * 2, r * 2 - 2).fillRect(Math.round(q.x) - r + 1, Math.round(q.y) - r, r * 2 - 2, r * 2) }
  }
}
const game = new Phaser.Game({ type: Phaser.AUTO, pixelArt: true, backgroundColor: '#172827', banner: false, scale: { parent: 'game', mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH, width: 320, height: 180 }, input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true }, scene: Forest })

// ---- interface in HTML, so text stays sharp and several fingers work
for (const [id, text] of [['l-temp', t.temp], ['l-smoke', t.smoke], ['l-mash', t.mashLeft], ['l-jars', t.jars], ['rotate', t.rotate], ['pause', t.pause]]) $(id).textContent = text
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch')
$('acts').innerHTML = `<button id="main"><i></i><kbd>␣</kbd><span></span></button><button id="b-net"><kbd>R</kbd><span></span></button><button id="b-whistle"><kbd>E</kbd><span>${t.whistle}</span></button>`
const doAct = a => { if (run && !paused) { act(run, a); messages(); if (run.over) finish() } }
const mainDown = () => { if (!run || paused) return; const a = suggest(run); if (a === 'hold') input.hold = true; else doAct(a) }
const letHold = () => { input.hold = false }
const press = (id, fn) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); $(id).setPointerCapture(e.pointerId); fn() }); $(id).addEventListener('click', e => { if (e.detail === 0) fn() }) }
press('main', mainDown); press('b-net', () => doAct('net')); press('b-whistle', () => doAct('whistle'))
for (const e of ['pointerup', 'pointercancel']) $('main').addEventListener(e, letHold)
const pad = $('stick')
const steer = e => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46; let y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; stick.x = x; stick.y = y; pad.firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)` }
const letGo = () => { stick.x = stick.y = 0; pad.firstElementChild.style.transform = '' }
pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); steer(e) }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) steer(e) })
for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(e, letGo)
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || paused) return
  if (/^(arrow|[wasd]$)/.test(k)) keys.add(k)
  else if (e.repeat) { if (k === ' ') e.preventDefault(); return } else if (k === ' ') mainDown(); else if (k === 'r') doAct('net'); else if (k === 'e') doAct('whistle'); else if (k === 'p') pause(); else return
  e.preventDefault()
})
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); if (k === ' ') letHold() })
addEventListener('blur', () => { keys.clear(); letHold(); letGo(); pause() })
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
$('pause').onclick = () => pause()

let toastUntil = 0
function toast (m, ms = 3200) { $('toast').textContent = m; toastUntil = performance.now() + ms }
function messages () {
  for (const e of run.events.splice(0)) {
    const m = { lookout: t.lookout[e.side === 'north' ? 0 : 1], whistle: t.whistleMsg, wood: t.woodMsg, stage: t.stageMsg[e.stage] }[e.id] || (e.id !== 'stage' && t[e.id])
    if (typeof m === 'string') toast(m, e.id === 'stage' ? 5000 : 3200)
  }
}
function hud (fps) {
  if (performance.now() > toastUntil && $('toast').textContent) $('toast').textContent = ''
  const s = run; $('pause').hidden = paused; $('acts').hidden = paused; $('hud').hidden = !s; $('info').hidden = !s; if (!s) return
  const gas = s.heat === 'gas'; const [a, b] = s.cuts
  $('temp').lastElementChild.style.left = Math.min(100, s.temp) + '%'; $('smokeBar').firstElementChild.style.width = s.smoke * 100 + '%'
  $('l-fuel').textContent = gas ? t.gasLeft : t.logs; $('fuel').textContent = gas ? Math.round(s.gas) + ' % · ' + '▮'.repeat(s.gasLevel) + '▯'.repeat(4 - s.gasLevel) : s.pile + (s.carry ? ' + ' + s.carry : '')
  // the pot empties from right to left: tails at the left end come last
  const [f, h, l, gone] = $('mash').children; $('mash').style.flexDirection = 'row-reverse'; f.style.width = a * 100 + '%'; h.style.width = (b - a) * 100 + '%'; l.style.width = (1 - b) * 100 + '%'; gone.style.width = s.progress * 100 + '%'
  const n = jars(s); $('jars').innerHTML = n + (s.jar.foreshots > 0.002 ? ` <b>${t.badJar}</b>` : '')
  $('money').textContent = '$' + s.money + (s.player.hidden ? ' · ' + t.hidden : '')
  $('alarm').textContent = s.alarm === null ? '' : t.law + ' ' + Math.ceil(s.alarm) + ' s'
  const todo = suggest(s); const urgent = ['pour', 'finish', 'damp', 'hold', 'feed'].includes(todo)
  $('main').children[2].textContent = t.main[gas && todo === 'feed' ? 'flame' : todo]; $('main').classList.toggle('hot', urgent); $('main').disabled = ['ok', 'far', 'fetch', 'bottle'].includes(todo)
  $('main').firstElementChild.style.width = s.alarm === null ? 0 : s.dismantle / T.dismantleSeconds * 100 + '%'
  $('b-net').lastElementChild.textContent = s.net ? t.netDown : t.netUp; $('b-net').classList.toggle('on', s.net); $('b-net').disabled = s.netWork > 0; $('b-whistle').disabled = s.whistle > 0
  $('dbg').textContent = `PROTOTYPE · ${fps.toFixed(0)} fps`
}

// ---- between Runs
const camp = { day: 1, money: T.money, level: 1, mash: { kind: 'good', left: 0 }, note: t.firstMash }
const sheet = html => { paused = true; $('start').hidden = false; $('end').hidden = true; $('start').innerHTML = `<div>${html}</div>` }
const choice = (id, title, info, off) => `<button id="${id}" ${off ? 'disabled' : ''}>${title}<span>${info}</span></button>`
function pause () { if (!run || run.over || paused) return; sheet(`<h1>${t.pause}</h1><p>${t.intro}</p><button class="hot" id="resume">${t.resume}</button>`); $('resume').onclick = () => { $('start').hidden = true; paused = false } }
function menu () {
  const c = camp; run = null
  const head = (text) => `<h1>${c.level === 1 ? t.title : t.camp}</h1><p>${t.day} ${c.day} · $${c.money}<br>${text}</p>`
  if (!c.mash) {
    const p = T.mash
    sheet(head((c.note ? c.note + ' ' : '') + t.barrelEmpty) + `<div class="pick">${choice('m-simple', `${t.simple} · $${p.simple.price}`, t.simpleInfo, c.money < p.simple.price)}${choice('m-good', `${t.good} · $${p.good.price}`, t.goodInfo, c.money < p.good.price)}${choice('job', `${t.job} · +$${T.oddJob}`, t.jobInfo)}</div>`)
    for (const k of ['simple', 'good']) $('m-' + k).onclick = () => { c.money -= p[k].price; c.mash = { kind: k, left: p[k].days }; c.note = ''; menu() }
    $('job').onclick = () => { c.money += T.oddJob; c.day++; c.note = ''; menu() }
  } else if (c.mash.left > 0) {
    sheet(head(t.barrelWorks(c.mash.left)) + `<button class="hot" id="wait">${t.wait(c.mash.left)}</button>`)
    $('wait').onclick = () => { c.day += c.mash.left; c.mash.left = 0; menu() }
  } else {
    sheet(head(c.level === 1 ? t.intro + ' ' + c.note : t.barrelReady) + `<div class="pick">${choice('go-wood', t.wood, t.woodInfo)}${choice('go-gas', t.gas, t.gasInfo, c.money < T.gasPrice)}</div><p style="margin:12px 0 0">${document.body.classList.contains('touch') ? t.touch : t.keys}</p>`)
    for (const h of ['wood', 'gas']) $('go-' + h).onclick = () => begin(h)
  }
}
function begin (heat) { run = createRun(map, heat, { level: camp.level, money: camp.money, mash: camp.mash.kind }); keys.clear(); letHold(); letGo(); toastUntil = 0; $('start').hidden = true; $('end').hidden = true; paused = false; document.activeElement?.blur() }
function finish () {
  paused = true; $('toast').textContent = ''; const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`; const pc = v => Math.round(v * 100) + ' %'; const raid = run.over === 'raid'
  camp.mash = null; camp.level++; camp.day++; camp.note = ''
  $('end').hidden = false
  $('end').innerHTML = `<div><h1>${t[run.over]}</h1>${raid ? `<p>${t.rebuilt} −$${Math.min(run.money, T.newStill)}</p>` : `<label for="water">${t.water}: <span id="w"></span></label><input type="range" id="water" min="0" max="100" value="0"><dl id="res"></dl>`}<button class="hot" id="again"></button></div>`
  let worth = 0
  const show = () => { const w = $('water').value / 100; const r = result(run, w); worth = r.revenue; $('w').textContent = pc(w); $('res').innerHTML = row(t.steady, pc(r.steady)) + row(t.fs, pc(r.foreshots)) + row(t.tl, pc(r.tails)) + row(t.quality, Math.round(r.quality)) + row(t.jars, r.litres.toFixed(1)); $('again').textContent = worth ? `${t.sell} $${worth}` : t.toCamp }
  if (raid) $('again').textContent = t.toCamp; else { $('water').oninput = show; show() }
  $('again').onclick = () => { camp.money = raid ? Math.max(0, run.money - T.newStill) : run.money + worth; menu() }
}
window.claude?.hot?.snapshot?.(() => ({}))
menu()
// state hooks for automated playtests
window.render_game_to_text = () => JSON.stringify({ paused, day: camp.day, purse: camp.money, barrel: camp.mash ? camp.mash.left : -1, ...(run && { over: run.over, heat: run.heat, x: Math.round(run.player.x), y: Math.round(run.player.y), temp: Math.round(run.temp), pile: run.pile, net: run.net, stage: stage(run), jars: jars(run), todo: suggest(run), visitors: run.npcs.length, alarm: run.alarm !== null }) })
window.proto = { get run () { return run }, camp, game }
