import { cpSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { test as base, expect, type Page } from '@playwright/test'
import { playerX } from './game'

const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }

/** A web host with its own copy of the built game, which can go away or receive a new version. */
class Host {
  readonly #folder = mkdtempSync(join(tmpdir(), 'last-jar-'))
  readonly #server: Server

  constructor () {
    cpSync('dist/game', this.#folder, { recursive: true })
    this.#server = createServer((request, response) => {
      const path = new URL(request.url!, 'http://host').pathname.replace(/^\/last-jar\//, '') || 'index.html'
      try {
        const body = readFileSync(join(this.#folder, path))
        response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body)
      } catch {
        response.writeHead(404).end()
      }
    })
  }

  async open (): Promise<string> {
    await new Promise<void>(resolve => this.#server.listen(0, 'localhost', resolve))
    return `http://localhost:${(this.#server.address() as AddressInfo).port}/last-jar/`
  }

  cut (): void {
    this.#server.close()
    this.#server.closeAllConnections()
  }

  /** Like a deployment: the script gets a new name everywhere, and the old file is gone. */
  deployNewVersion (): string {
    const old = readdirSync(join(this.#folder, 'assets')).find(name => name.endsWith('.js'))!
    renameSync(join(this.#folder, 'assets', old), join(this.#folder, 'assets', 'index-second.js'))
    for (const file of ['index.html', 'sw.js']) {
      const text = readFileSync(join(this.#folder, file), 'utf8')
      writeFileSync(join(this.#folder, file), text.replaceAll(old, 'index-second.js').replace(/const version = "\w+"/, 'const version = "second"'))
    }
    return 'index-second.js'
  }

  remove (): void {
    this.cut()
    rmSync(this.#folder, { recursive: true })
  }
}

const test = base.extend<{ host: Host }>({
  host: async ({}, use) => {
    const host = new Host()
    await use(host)
    host.remove()
  }
})

async function expectWalking (page: Page): Promise<void> {
  await expect(page.locator('#world canvas')).toBeVisible()
  const before = await playerX(page)
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => playerX(page)).toBeGreaterThan(before + 5)
  await page.keyboard.up('ArrowRight')
}

const readyForOffline = (page: Page) => page.evaluate(async () => { await navigator.serviceWorker.ready })
const script = (page: Page) => page.locator('script[type=module]').getAttribute('src')

test('after one complete load the game starts and runs without a connection', async ({ page, host }) => {
  await page.goto(await host.open())
  await readyForOffline(page)
  host.cut()
  await page.reload()
  await expectWalking(page)
})

test('a new version leaves the running game alone and is complete at the next start', async ({ page, host }) => {
  await page.goto(await host.open())
  await readyForOffline(page)
  await expectWalking(page)
  const position = await playerX(page)

  const second = host.deployNewVersion()
  await page.evaluate(async () => {
    const registration = (await navigator.serviceWorker.getRegistration())!
    const first = registration.active
    await registration.update()
    while (registration.active === first) await new Promise(resolve => setTimeout(resolve, 20))
  })
  expect(await playerX(page)).toBe(position)
  expect(await script(page)).not.toContain(second)

  host.cut()
  await page.reload()
  expect(await script(page)).toContain(second)
  await expectWalking(page)
})

test('browsers accept the game as an app of its own', async ({ page, host }) => {
  await page.goto(await host.open())
  const browser = await page.context().newCDPSession(page)
  const { installabilityErrors } = await browser.send('Page.getInstallabilityErrors')
  // Tests run in a private window, which is the one reason not to install that may remain.
  expect(installabilityErrors.map(error => error.errorId).filter(id => id !== 'in-incognito')).toEqual([])
  const { data } = await browser.send('Page.getAppManifest')
  expect(JSON.parse(data!)).toMatchObject({ display: 'fullscreen', orientation: 'landscape' })
})
