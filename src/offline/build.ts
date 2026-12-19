import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

/** Writes the service worker into the finished build, with the list of all files and a version made from them. */
export function offline (): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    writeBundle ({ dir }) {
      const files = readdirSync(dir!, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && entry.name !== 'sw.js')
        .map(entry => join(entry.parentPath, entry.name).slice(dir!.length + 1).replaceAll('\\', '/'))
        .sort()
      const worker = readFileSync(new URL('./sw.js', import.meta.url), 'utf8')
      const content = createHash('sha256').update(worker)
      for (const file of files) content.update(file).update(readFileSync(join(dir!, file)))
      writeFileSync(join(dir!, 'sw.js'), worker
        .replace('__VERSION__', content.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(files)))
    }
  }
}
