import { test as base, expect, type Page } from '@playwright/test'

/** Opens the game and fails the test on any error the page reports. */
export const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(String(error)))
    page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()) })
    await page.clock.install() // runs in real time until a test runs it forward
    await page.goto('./')
    await expect(page.locator('#world canvas')).toBeVisible()
    await use(page)
    expect(errors).toEqual([])
  }
})

export const playerX = (page: Page): Promise<number> => page.evaluate(() => window.readGame().player.x)

/** Walking east from the start ends at an oak with a bush in front of it. */
export const expectAtOak = (page: Page): Promise<void> => expect.poll(() => playerX(page)).toBeGreaterThan(350)

/** Checks that holding a direction gets the character nowhere. */
export async function expectStandingStill (page: Page): Promise<void> {
  const before = await playerX(page)
  await page.waitForTimeout(400)
  expect(await playerX(page)).toBe(before)
}

export { expect }
