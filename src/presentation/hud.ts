import { filledJars, heatZone, type GameState, type Stage } from '../rules'

const element = (id: string): HTMLElement => document.getElementById(id)!

function setText (node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text
}

const percent = (share: number): string => `${Math.round(Math.max(0, Math.min(1, share)) * 1000) / 10}%`

/** The meters which are always on screen: heat, smoke, logs, the Mash left in the pot and the filled jars. */
export class Hud {
  constructor () {
    const zone = element('zone')
    zone.style.left = `${heatZone[0]}%`
    zone.style.width = `${heatZone[1] - heatZone[0]}%`
  }

  show ({ run, pile, carry, stock }: GameState): void {
    element('heat').style.left = percent(run.temperature / 100)
    element('smoke').style.width = percent(run.smoke)
    setText(element('logs'), carry ? `${pile} + ${carry}` : `${pile}`)

    const [foreshotsEnd, tailsBegin] = run.cuts
    const parts: Record<Stage, [from: number, to: number]> = {
      foreshots: [0, foreshotsEnd], good: [foreshotsEnd, tailsBegin], tails: [tailsBegin, 1]
    }
    for (const [stage, [from, to]] of Object.entries(parts)) {
      const part = element(`mash-${stage}`)
      part.style.width = percent(to - from)
      const left = run.phase === 'spent' ? 0 : (to - Math.max(from, run.progress)) / (to - from)
      ;(part.firstElementChild as HTMLElement).style.width = percent(left)
    }

    const bottled = stock.reduce((sum, batch) => sum + batch.jars, 0)
    setText(element('jars'), `${run.phase === 'spent' ? bottled : filledJars(run)}`)
    element('tainted').hidden = run.phase !== 'burning' || run.jar.foreshots === 0
  }
}
