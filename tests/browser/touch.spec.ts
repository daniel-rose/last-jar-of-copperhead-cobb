import type { CDPSession, Page } from '@playwright/test'
import { expect, expectAtOak, expectStandingStill, playerX, test } from './game'

type Finger = { x: number, y: number, id: number }

async function middle (page: Page, selector: string): Promise<{ x: number, y: number }> {
  const box = (await page.locator(selector).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

const touch = (fingers: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Finger[]) =>
  fingers.send('Input.dispatchTouchEvent', { type, touchPoints })

/** Puts a thumb on the stick, pushes it east and keeps it there. */
async function pushStickEast (page: Page): Promise<{ fingers: CDPSession, thumb: Finger }> {
  const fingers = await page.context().newCDPSession(page)
  const stick = await middle(page, '#stick')
  const thumb = { x: stick.x + 60, y: stick.y, id: 0 }
  await touch(fingers, 'touchStart', [{ ...stick, id: 0 }])
  await touch(fingers, 'touchMove', [thumb])
  return { fingers, thumb }
}

test('walk with the stick and rummage with the other thumb, in German', async ({ game }) => {
  const action = game.locator('#action')
  await expect(action).toHaveText('Nichts zu tun')
  const { fingers, thumb } = await pushStickEast(game)
  await expectAtOak(game)
  await expect(action).toHaveText('Im Busch wühlen')

  const hint = await game.locator('#message').textContent()
  await touch(fingers, 'touchStart', [thumb, { ...await middle(game, '#action'), id: 1 }])
  await expect(game.locator('#message')).not.toHaveText(hint!)

  await touch(fingers, 'touchEnd', [])
  await expectStandingStill(game)
})

test('the pause button works while the other thumb holds the stick', async ({ game }) => {
  const { fingers, thumb } = await pushStickEast(game)
  const pause = { ...await middle(game, '#pause'), id: 1 }
  await touch(fingers, 'touchStart', [thumb, pause])
  await touch(fingers, 'touchEnd', [thumb])
  await expect(game.getByRole('button', { name: 'Weiter' })).toBeVisible()
  await expectStandingStill(game)
})

test('holding the phone upright asks to turn it and stops the game', async ({ game }) => {
  const turn = game.getByText('Dreh dein Handy quer')
  await expect(turn).toBeHidden()
  const landscape = game.viewportSize()!
  await game.setViewportSize({ width: landscape.height, height: landscape.width })
  await expect(turn).toBeVisible()

  await game.keyboard.down('ArrowRight')
  await expectStandingStill(game)
  await game.keyboard.up('ArrowRight')

  await game.setViewportSize(landscape)
  await expect(turn).toBeHidden()
  const before = await playerX(game)
  await pushStickEast(game)
  await expect.poll(() => playerX(game)).toBeGreaterThan(before + 5)
})

test('the clock is readable and resting works by touch, in German', async ({ game }) => {
  const clock = game.locator('#clock')
  await expect(clock).toContainText('Frühling, Tag 1')
  await game.getByRole('button', { name: 'Rasten' }).tap()
  await game.getByRole('button', { name: 'Abends, 18:00' }).tap()
  await expect(clock).toContainText('18:00')
})
