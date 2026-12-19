// PROTOTYPE. Rules of one Run, with no rendering. All tuning numbers live in T.
export const T = {
  zone: [52, 74], runSeconds: 150, netHeat: 15, foreshotsEnd: 0.14, heartsEnd: 0.82,
  logFuel: 26, maxFuel: 110, woodStart: 8, woodCarry: 3, gasDrain: 0.95,
  stillRange: 90, netRange: 44, noticeSeconds: 3, forgetSeconds: 5, fov: 0.62,
  alarmSeconds: 45, dismantleSeconds: 5, bribe: 25, bribeChance: 0.9, whistleRange: 140, whistleCooldown: 7,
  playerSpeed: 66, cargoSpeed: 46, walkSpeed: 21, fleeSpeed: 36,
  money: 120, gasPrice: 80, litres: 12, pricePerLitre: 22, netSeconds: 0.8,
  firstVisitor: 24, calm: [30, 14], mash: { simple: { price: 30, days: 3, best: 75 }, good: { price: 70, days: 4, best: 100 } }, oddJob: 45, newStill: 100
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// level 1 is the first Run; visitors come more often with every Run
export function createRun (map, heat, { rng = Math.random, level = 1, money = T.money, mash = 'good' } = {}) {
  return {
    map, heat, rng, level, mash, time: 0, over: null,
    money: money - (heat === 'gas' ? T.gasPrice : 0),
    player: { x: map.still[0] - 10, y: map.still[1] + 18, dir: 'f', flip: false, moving: false, hidden: false, cargo: null },
    temp: 8, fuel: 0, gas: 100, gasLevel: 0, spareGas: heat === 'gas',
    smoke: 0, fresh: 0, net: false, netWork: 0, pile: T.woodStart, carry: 0,
    wood: map.wood.map(([x, y]) => ({ x, y, back: 0 })),
    progress: 0, cuts: [T.foreshotsEnd + (rng() - 0.5) * 0.05, T.heartsEnd + (rng() - 0.5) * 0.08],
    jar: { foreshots: 0, hearts: 0, tails: 0 }, wasted: 0, inZone: 0, flowing: 0, scorch: 0,
    npcs: [], nextNpc: T.firstVisitor, spawned: 0, whistle: 0, alarm: null, dismantle: 0, events: []
  }
}

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const still = s => ({ x: s.map.still[0], y: s.map.still[1] })
export const nearStill = s => Math.abs(s.player.x - s.map.still[0] + 8) < 66 && Math.abs(s.player.y - s.map.still[1] - 8) < 26
export const stage = s => s.progress <= 0 ? 'none' : s.progress < s.cuts[0] ? 'foreshots' : s.progress < s.cuts[1] ? 'hearts' : 'tails'
const say = (s, id, data) => s.events.push({ id, ...data })

export function act (s, what) {
  if (s.over) return false
  const near = nearStill(s)
  if (what === 'feed' && near && !s.net) {
    if (s.heat === 'gas') { s.gasLevel = Math.min(4, s.gasLevel + 1); return true }
    if (s.pile < 1 || s.fuel > T.maxFuel - 8) return false
    s.pile--; s.fuel = Math.min(T.maxFuel, s.fuel + T.logFuel); s.fresh = 0.35; return true
  }
  if (what === 'damp' && near) {
    if (s.heat === 'gas') s.gasLevel = Math.max(0, s.gasLevel - 1)
    else { s.fuel *= 0.5; s.fresh = 0; s.smoke *= 0.3 }
    return true
  }
  if (what === 'net' && s.netWork <= 0) { s.netWork = T.netSeconds; return true } // the Partner does it, so it works from anywhere
  if (what === 'pour' && near && s.progress > 0) {
    s.wasted += s.jar.hearts; s.jar = { foreshots: 0, hearts: 0, tails: 0 }; say(s, 'poured'); return true
  }
  if (what === 'finish' && near && s.progress > s.cuts[0]) { s.over = 'done'; return true }
  if (what === 'whistle' && s.whistle <= 0) {
    s.whistle = T.whistleCooldown
    for (const n of s.npcs) if (n.mode === 'walk' && dist(n, s.player) < T.whistleRange) { n.lure = { x: s.player.x, y: s.player.y, wait: 3.5 }; n.mode = 'lured' }
    say(s, 'whistle'); return true
  }
  return false
}

export function tick (s, dt, input) {
  if (s.over) return
  s.time += dt
  s.whistle = Math.max(0, s.whistle - dt)
  movePlayer(s, dt, input)
  if (s.netWork > 0 && (s.netWork -= dt) <= 0) { s.net = !s.net; say(s, s.net ? 'netOn' : 'netOff') }
  burn(s, dt)
  people(s, dt)
  if (s.alarm !== null) {
    s.alarm -= dt
    s.dismantle = input.hold && nearStill(s) ? s.dismantle + dt : Math.max(0, s.dismantle - dt)
    if (s.dismantle >= T.dismantleSeconds) s.over = 'escaped'
    else if (s.alarm <= 0) s.over = 'raid'
  }
}

function movePlayer (s, dt, { dx = 0, dy = 0 }) {
  const p = s.player; const l = Math.hypot(dx, dy)
  p.moving = l > 0.15
  if (p.moving) {
    const v = (p.cargo ? T.cargoSpeed : T.playerSpeed) * Math.min(1, l) * dt / l
    if (!blocked(s.map, p.x + dx * v, p.y)) p.x += dx * v
    if (!blocked(s.map, p.x, p.y + dy * v)) p.y += dy * v
    if (Math.abs(dx) > Math.abs(dy)) { p.dir = 's'; p.flip = dx < 0 } else { p.dir = dy > 0 ? 'f' : 'b'; p.flip = false }
  }
  p.hidden = s.map.bushes.some(([x, y]) => Math.hypot(p.x - x, p.y - y + 3) < 11)
  for (const w of s.wood) {
    if (w.back > 0) w.back -= dt
    else if (s.heat === 'wood' && s.carry < T.woodCarry && dist(p, w) < 11) { s.carry++; w.back = 28; say(s, 'wood') }
  }
  if (s.carry && nearStill(s)) { s.pile += s.carry; s.carry = 0; say(s, 'stacked') }
  if (s.spareGas && !p.cargo && Math.hypot(p.x - s.map.cache[0], p.y - s.map.cache[1]) < 13) { p.cargo = 'gas'; s.spareGas = false; say(s, 'gasTaken') }
  if (p.cargo && nearStill(s)) { p.cargo = null; s.gas = 100; say(s, 'gasSwapped') }
}

function burn (s, dt) {
  let target
  if (s.heat === 'gas') {
    const level = s.gas > 0 ? s.gasLevel : 0
    s.gas = Math.max(0, s.gas - level * 0.34 * T.gasDrain * dt)
    target = [8, 42, 64, 80, 96][level]; s.smoke = 0
  } else {
    s.fuel = Math.max(0, s.fuel - dt * (0.55 + s.fuel * 0.009))
    target = 12 + s.fuel * 0.92
    s.fresh = Math.max(0, s.fresh - dt * 0.07)
    const smoke = s.fuel < 2 ? 0 : clamp((s.fuel - 48) / 60, 0.06, 1) + s.fresh
    s.smoke += (clamp(smoke * (s.net ? 0.6 : 1), 0, 1) - s.smoke) * dt * 1.5
  }
  if (s.net && target > 15) target += T.netHeat // the net traps the heat
  s.temp += (target - s.temp) * dt * 0.2
  if (s.temp > 48) {
    const step = dt / T.runSeconds * (s.temp < T.zone[0] ? 0.55 : s.temp > T.zone[1] ? 1.35 : 1)
    const kind = stage({ ...s, progress: s.progress + step }); const before = stage(s)
    s.progress = Math.min(1, s.progress + step); s.jar[kind] += step; s.flowing += dt
    if (s.temp >= T.zone[0] && s.temp <= T.zone[1]) s.inZone += dt
    if (s.temp > T.zone[1]) s.scorch += dt * (s.temp - T.zone[1]) / 100
    if (kind !== before) say(s, 'stage', { stage: kind })
    if (s.progress >= 1) s.over = 'done'
  }
}

const R = { oak: 9, spruce: 9, stump: 7, rock: 7 }
const radius = n => R[n.replace(/\d/, '')]
export function blocked (map, x, y) {
  if (x < 6 || x > 428 || y < 28 || y > 262) return true
  if (Math.abs(x - map.still[0]) < 43 && y > map.still[1] - 14 && y < map.still[1] + 3) return true
  return map.props.some(([n, a, b]) => Math.abs(x - a) < radius(n) - 2 && y > b - 6 && y < b + 2)
}
export function clearView (map, ax, ay, bx, by) {
  const l = Math.hypot(bx - ax, by - ay) || 1
  for (const [n, x, y] of map.props) {
    if (n === 'stump') continue
    const t = ((x - ax) * (bx - ax) + (y - 4 - ay) * (by - ay)) / l
    if (t < 6 || t > l - 6) continue
    if (Math.hypot(ax + (bx - ax) * t / l - x, ay + (by - ay) * t / l - y + 4) < 8) return false
  }
  return true
}
export function canSee (s, n, t, range) {
  const d = dist(n, t)
  if (d > range) return false
  let a = Math.atan2(t.y - n.y, t.x - n.x) - n.angle
  a = Math.atan2(Math.sin(a), Math.cos(a))
  return Math.abs(a) < T.fov && clearView(s.map, n.x, n.y, t.x, t.y)
}

function people (s, dt) {
  s.nextNpc -= dt
  if (s.nextNpc <= 0 && s.npcs.length < (s.level < 3 ? 1 : 2)) {
    const kind = ++s.spawned % 4 === 0 ? 'patrol' : s.spawned % 2 ? 'hiker' : 'hunter'
    const route = s.map.paths[0]; const back = s.rng() < 0.5; const at = back ? route.length - 1 : 0
    s.npcs.push({ kind, x: route[at][0], y: route[at][1], next: back ? at - 1 : 1, step: back ? -1 : 1, mode: 'walk', angle: 0, notice: 0, moving: true, dir: 's', look: s.rng() * 9 })
    s.nextNpc = Math.max(13, T.calm[0] - s.level * 3) + s.rng() * T.calm[1]
    say(s, 'lookout', { kind, side: back ? 'south' : 'north' })
  }
  const home = still(s)
  for (const n of s.npcs) {
    const route = s.map.paths[0]
    let goal = null; let v = T.walkSpeed
    if (n.mode === 'walk' || n.mode === 'bribed') {
      const q = route[n.next]
      if (!q) { n.gone = true; continue }
      goal = { x: q[0], y: q[1] }
      if (dist(n, goal) < 4) n.next += n.step
      if (n.mode === 'walk' && s.smoke > 0.42 && dist(n, home) < 60 + s.smoke * 110 && !n.curious) { n.mode = 'lured'; n.curious = true; n.lure = { x: home.x + (n.x < home.x ? -46 : 46), y: home.y + 14, wait: 2 }; say(s, 'smokeSeen', { kind: n.kind }) }
    } else if (n.mode === 'lured') {
      goal = n.lure; v *= 1.25
      if (dist(n, goal) < 7) { goal = null; n.lure.wait -= dt; n.angle += dt * 1.6; if (n.lure.wait <= 0) resume(n, route) }
      else if ((n.lure.age = (n.lure.age || 0) + dt) > 12) resume(n, route)
    } else if (n.mode === 'flee') {
      v = T.fleeSpeed; const e = exit(n); goal = e
      if (dist(n, e) < 8 || n.x < 2) {
        n.gone = true
        if (s.alarm === null) { s.alarm = T.alarmSeconds; say(s, 'reported') }
      } else if (dist(n, s.player) < 14 && !n.asked) {
        n.asked = true
        if (n.kind !== 'patrol' && s.money >= T.bribe && s.rng() < T.bribeChance) { s.money -= T.bribe; n.mode = 'bribed'; n.notice = 0; resume(n, route, 'bribed'); say(s, 'bribed') } else say(s, 'refused', { kind: n.kind })
      }
    }
    if (goal) {
      const d = dist(n, goal) || 1; let ux = (goal.x - n.x) / d; let uy = (goal.y - n.y) / d
      for (const [p, x, y] of s.map.props) { const g = Math.hypot(n.x - x, n.y - y + 2); if (g < radius(p) + 4 && g > 0.1) { ux += (n.x - x) / g * 0.9 - (n.y - y) / g * 0.5; uy += (n.y - y + 2) / g * 0.9 + (n.x - x) / g * 0.5 } }
      const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l
      n.x += ux * v * dt; n.y += uy * v * dt
      let turn = Math.atan2(uy, ux) + (n.mode === 'walk' ? Math.sin(s.time * 0.9 + n.look) * 0.75 : 0) - n.angle
      turn = Math.atan2(Math.sin(turn), Math.cos(turn)); n.angle += turn * Math.min(1, dt * 5)
      n.moving = true
    } else n.moving = false
    const c = Math.cos(n.angle); const si = Math.sin(n.angle)
    n.dir = Math.abs(c) > Math.abs(si) * 0.9 ? 's' : si > 0 ? 'f' : 'b'; n.flip = n.dir === 's' && c < 0
    if (n.mode === 'walk' || n.mode === 'lured') {
      const p = s.player
      const seen = canSee(s, n, { x: home.x, y: home.y - 4 }, s.net ? T.netRange : T.stillRange) ||
        (!p.hidden && Math.hypot(p.x - home.x, p.y - home.y) < 62 && canSee(s, n, p, s.net ? 55 : T.stillRange))
      n.notice = clamp(n.notice + (seen ? dt / Math.max(1.6, T.noticeSeconds - (s.level - 1) * 0.35) : -dt / T.forgetSeconds), 0, 1)
      if (n.notice >= 1) { n.mode = 'flee'; say(s, 'caught', { kind: n.kind }) }
    }
  }
  const before = s.npcs.length
  s.npcs = s.npcs.filter(n => !n.gone)
  if (before && !s.npcs.length && s.alarm === null) say(s, 'clear')
}
const exit = n => ({ x: -6, y: n.y < 150 ? 66 : 230 })
function resume (n, route, mode = 'walk') {
  n.mode = mode
  let best = 1e9
  route.forEach(([x, y], i) => { const d = Math.hypot(x - n.x, y - n.y); if (d < best) { best = d; n.next = i } })
}

export function result (s, water = 0) {
  const j = s.jar; const total = j.foreshots + j.hearts + j.tails
  if (s.over === 'raid' || total < 0.02) return { litres: 0, quality: 0, revenue: 0, steady: 0, foreshots: 0, tails: 0, scorch: s.scorch }
  const foreshots = j.foreshots / total; const tails = j.tails / total; const steady = s.flowing ? s.inZone / s.flowing : 0
  const thin = Math.abs(water - 0.35)
  const quality = clamp(35 + 65 * steady - foreshots * 260 - tails * 130 - s.scorch * 5 - Math.max(0, thin - 0.05) * 150, 0, 100) * T.mash[s.mash].best / 100
  const litres = total * T.litres * (1 + water)
  return { litres, quality, steady, foreshots, tails, scorch: s.scorch, revenue: Math.round(litres * T.pricePerLitre * (0.25 + quality / 100)) }
}

export const jars = s => Math.floor((s.jar.foreshots + s.jar.hearts + s.jar.tails) * T.litres + 0.02)

// The one thing worth doing now. Drives the big action button.
export function suggest (s) {
  if (s.alarm !== null) return nearStill(s) ? 'hold' : 'far'
  if (!nearStill(s)) return s.heat === 'wood' && s.pile + s.carry < 2 ? 'fetch' : 'far'
  const st = stage(s); const extra = s.net ? T.netHeat : 0
  if ((st === 'hearts' || st === 'tails') && s.jar.foreshots > 0) return 'pour'
  if (st === 'tails') return 'finish'
  if (s.heat === 'gas') {
    if (s.gas <= 0) return 'bottle'
    const heading = [8, 42, 64, 80, 96][s.gasLevel] + extra
    return heading < T.zone[0] ? (s.net ? 'net' : 'feed') : heading > T.zone[1] ? 'damp' : 'ok'
  }
  const heading = 12 + s.fuel * 0.92 + extra
  if (heading > T.zone[1] + 4 && s.temp > T.zone[1] - 4) return 'damp'
  if (heading < 60) return s.net ? 'net' : s.pile > 0 ? 'feed' : 'fetch'
  return 'ok'
}
