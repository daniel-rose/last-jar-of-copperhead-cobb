/** Chance, as plain data: each draw returns the state for the next one (mulberry32). */
export function draw (random: number): { value: number, random: number } {
  const next = (random + 0x6d2b79f5) >>> 0
  let t = Math.imul(next ^ (next >>> 15), next | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return { value: ((t ^ (t >>> 14)) >>> 0) / 2 ** 32, random: next }
}
