import type { CDPSession, Page } from '@playwright/test'
import { expect, expectAtOak, expectStandingStill, playerX, test } from './game'

type Finger = { x: number, y: number, id: number }

async function middle (page: Page, selector: string): Promise<{ x: number, y: number }> {
  const box = (await page.locator(selector).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

const touch = (fingers: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Finger[]) =>
  fingers.send('Input.dispatchTouchEvent', { type, touchPoints })

test('walk with the stick and rummage with the other thumb, in German', async ({ game, context }) => {
  const action = game.locator('#action')
  await expect(action).toHaveText('Nichts zu tun')
  const fingers = await context.newCDPSession(game)
  const stick = await middle(game, '#stick')
  const left = { ...stick, id: 0 }
  const pushed = { x: stick.x + 60, y: stick.y, id: 0 }

  await touch(fingers, 'touchStart', [left])
  await touch(fingers, 'touchMove', [pushed])
  await expectAtOak(game)
  await expect(action).toHaveText('Im Busch wühlen')

  const hint = await game.locator('#message').textContent()
  await touch(fingers, 'touchStart', [pushed, { ...await middle(game, '#action'), id: 1 }])
  await expect(game.locator('#message')).not.toHaveText(hint!)

  await touch(fingers, 'touchEnd', [])
  await expectStandingStill(game)
})

test('holding the phone upright asks to turn it and stops the game', async ({ game, context }) => {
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
  const fingers = await context.newCDPSession(game)
  const stick = await middle(game, '#stick')
  await touch(fingers, 'touchStart', [{ ...stick, id: 0 }])
  await touch(fingers, 'touchMove', [{ x: stick.x + 60, y: stick.y, id: 0 }])
  await expect.poll(() => playerX(game)).toBeGreaterThan(before + 5)
})
