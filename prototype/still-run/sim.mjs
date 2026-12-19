// PROTOTYPE. Plays the rules headlessly with bots to check the balance: node prototype/still-run/sim.mjs
import { readFileSync } from 'node:fs'
import { act, createRun, dist, result, suggest, tick } from './logic.js'
const map = JSON.parse(readFileSync(new URL('map.json', import.meta.url)))
const seeded = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
// react: seconds between two looks at the screen. net and chase: which tricks the player knows.
function play (heat, level, { react, net, chase }, seed) {
  const rng = seeded(seed); const s = createRun(map, heat, { rng, level }); const count = {}; let look = 0; let goal = null; let doIt = null
  const home = { x: map.still[0] - 8, y: map.still[1] + 12 }
  while (!s.over && s.time < 500) {
    const p = s.player
    if ((look -= 0.05) <= 0) {
      look = react * (0.6 + rng() * 0.8); doIt = suggest(s); goal = home
      const runner = s.npcs.find(n => n.mode === 'flee' && !n.asked); const danger = s.npcs.some(n => n.mode !== 'bribed' && n.mode !== 'flee' && dist(n, home) < 140)
      if (chase && runner) goal = runner
      else if (s.alarm === null && heat === 'wood' && !danger && s.pile + s.carry < 3) goal = s.wood.filter(w => w.back <= 0).sort((a, b) => dist(a, p) - dist(b, p))[0] || home
      else if (heat === 'gas' && s.spareGas && s.gas < 30) goal = { x: map.cache[0], y: map.cache[1] }
      if (net && s.netWork <= 0 && danger !== s.net) act(s, 'net')
      else if (doIt !== 'net' && doIt !== 'hold') act(s, doIt)
    }
    const d = dist(goal, p); let dx = d > 4 ? (goal.x - p.x) / d : 0; let dy = d > 4 ? (goal.y - p.y) / d : 0
    const ox = p.x; const oy = p.y
    tick(s, 0.05, { dx, dy, hold: s.alarm !== null })
    if (d > 4 && Math.hypot(p.x - ox, p.y - oy) < 0.8) { [dx, dy] = Math.floor(s.time / 2) % 2 ? [dy, -dx] : [-dy, dx]; tick(s, 0.05, { dx, dy }) }
    for (const e of s.events.splice(0)) count[e.id] = (count[e.id] || 0) + 1
  }
  return { s, count, r: result(s, 0.35) }
}
const N = 40
for (const heat of ['wood', 'gas']) for (const level of [1, 5]) for (const [name, skill] of Object.entries({ 'beginner': { react: 3 }, 'slow + net': { react: 3, net: true }, 'slow + net + chase': { react: 3, net: true, chase: true }, 'quick + net + chase': { react: 1, net: true, chase: true } })) {
  const a = Array.from({ length: N }, (_, i) => play(heat, level, skill, i + 1)); const avg = f => a.reduce((t, x) => t + f(x), 0) / N
  console.log(heat.padEnd(4), 'run', level, name.padEnd(20), 'done', (100 * avg(x => x.s.over === 'done')).toFixed(0).padStart(3) + '%', 'time', avg(x => x.s.time).toFixed(0).padStart(3), 'quality', avg(x => x.r.quality).toFixed(0).padStart(3), 'worth', avg(x => x.r.revenue).toFixed(0).padStart(3), 'noticed', avg(x => x.count.caught || 0).toFixed(1), 'visitors', avg(x => x.s.spawned).toFixed(1))
}
