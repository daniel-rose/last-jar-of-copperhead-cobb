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
