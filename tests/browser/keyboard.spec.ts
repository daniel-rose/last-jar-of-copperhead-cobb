import type { Page } from '@playwright/test'
import { expect, expectAtOak, expectStandingStill, playerX, test } from './game'

test('walk to a bush and rummage in it with the keyboard, in English', async ({ game }) => {
  const action = game.locator('#action')
  await expect(action).toHaveText('Nothing to do')
  await expect(game.locator('#stick')).toBeHidden()
  await expect(game.locator('#area')).toHaveText('Dry Gulp')
  await expect(game.locator('#homeward')).toBeHidden()

  await game.keyboard.down('ArrowRight')
  await expectAtOak(game)
  await game.keyboard.up('ArrowRight')
  await expect(action).toHaveText('Rummage in the bush')
  await expectStandingStill(game)

  const hint = await game.locator('#message').textContent()
  await game.keyboard.press('Space')
  await expect(game.locator('#message')).not.toHaveText(hint!)
  await expect(action).toHaveText('Nothing to do')
})

/** Steers to a point on the map with the arrow keys, a few pixels of game time at a time. */
async function walkTo (page: Page, x: number, y: number): Promise<void> {
  for (let i = 0; i < 120; i++) {
    const { player } = await page.evaluate(() => window.readGame())
    const keys = [
      Math.abs(x - player.x) > 5 && (x < player.x ? 'ArrowLeft' : 'ArrowRight'),
      Math.abs(y - player.y) > 5 && (y < player.y ? 'ArrowUp' : 'ArrowDown')
    ].filter(key => key !== false)
    if (!keys.length) return
    for (const key of keys) await page.keyboard.down(key)
    await page.clock.runFor(80)
    for (const key of keys) await page.keyboard.up(key)
  }
}

/** Corners of the way from the start in town to the Clearing in front of the Still. */
const wayToStill = [[348, 500], [348, 492], [548, 492], [548, 412], [604, 412], [604, 244], [612, 244], [612, 116], [620, 110]] as const

/** From the Still to one of the two wood spots south of it, and back. */
async function fetchLog (page: Page, spot: number): Promise<void> {
  await walkTo(page, spot, 160)
  await walkTo(page, 620, 110)
}

test('a Run is worked from fire to jar', async ({ game }) => {
  // The game's clock is run by hand, so that a Run of minutes takes seconds.
  test.setTimeout(120_000)
  const action = game.locator('#action')
  const sheet = game.getByRole('dialog', { name: 'Add water' })
  await game.clock.pauseAt(Date.now() + 1000)
  for (const [x, y] of wayToStill) await walkTo(game, x, y)
  await expect(action).toHaveText('Light the fire')
  await game.keyboard.press('Space')
  await expect(game.locator('#message')).toContainText('The fire is going')

  const seen = new Set<string>()
  for (let i = 0; i < 600 && !await sheet.isVisible(); i++) {
    if (parseInt((await game.locator('#logs').textContent())!) < 3) await fetchLog(game, i % 2 ? 590 : 654)
    const offer = await action.textContent()
    seen.add(offer!)
    if (await action.isEnabled()) await game.keyboard.press('Space')
    await game.clock.runFor(1000)
  }
  expect([...seen]).toEqual(expect.arrayContaining(['Add a log', 'Pour out Foreshots', 'Stop the Run']))

  const jars = sheet.locator('#preview-jars')
  const neat = Number(await jars.textContent())
  await game.keyboard.press('ArrowRight') // moves the slider, not the character
  for (let i = 0; i < 6; i++) await game.keyboard.press('ArrowRight')
  await expect(sheet.locator('#water-share')).toHaveText('35 %')
  const watered = Number(await jars.textContent())
  expect(watered).toBeGreaterThan(neat)

  await sheet.getByRole('button', { name: 'Fill the jars' }).click()
  await game.clock.runFor(100)
  await expect(sheet).toBeHidden()
  await expect(game.locator('#hud #jars')).toHaveText(`${watered}`)
})

test('losing focus pauses the game until the player carries on', async ({ game }) => {
  await game.keyboard.down('KeyA')
  await expect.poll(() => playerX(game)).toBeLessThan(225)
  await game.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(game.getByRole('heading', { name: 'Paused' })).toBeVisible()

  await game.keyboard.down('KeyD')
  await expectStandingStill(game)
  await game.keyboard.up('KeyD')

  await game.getByRole('button', { name: 'Keep going' }).click()
  const before = await playerX(game)
  await game.keyboard.down('KeyD')
  await expect.poll(() => playerX(game)).toBeGreaterThan(before + 5)
})

test('the clock runs, a menu stops it, and resting moves it on', async ({ game }) => {
  const clock = game.locator('#clock')
  const time = (): Promise<number> => game.evaluate(() => window.readGame().time)
  await expect(clock).toContainText('08:00')
  await expect(clock).toContainText('Spring, day 1')
  const start = await time()
  await expect.poll(time).toBeGreaterThan(start)

  await game.getByRole('button', { name: 'Rest' }).click()
  await expect(game.getByRole('heading', { name: 'Rest until' })).toBeVisible()
  const stopped = await time()
  await game.waitForTimeout(400)
  expect(await time()).toBe(stopped)

  await game.getByRole('button', { name: 'Night, 22:00' }).click()
  await expect(clock).toContainText('22:00')
  await game.keyboard.press('KeyR')
  await game.getByRole('button', { name: 'Morning, 6:00' }).click()
  await expect(clock).toContainText('Spring, day 2')
})
