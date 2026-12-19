import { readdirSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { parseSync } from 'vite'
import { expect, test } from 'vitest'

// tsconfig.rules.json already keeps browser and Node globals out of the rules layer, because it compiles
// without their types. This covers what the compiler allows: imports, the wall clock and unseeded chance.
const allowed = ['src/rules', 'src/maps']
const files = allowed.flatMap(folder => readdirSync(folder, { recursive: true, encoding: 'utf8' })
  .filter(name => name.endsWith('.ts')).map(name => `${folder}/${name}`))

test('there are rules to check', () => {
  expect(files).toContain('src/rules/index.ts')
})

test.each(files)('%s imports only rules and map data', file => {
  const { module } = parseSync(file, readFileSync(file, 'utf8'))
  expect(module.dynamicImports, 'dynamic imports').toEqual([])
  const imported = [
    ...module.staticImports.map(entry => entry.moduleRequest.value),
    ...module.staticExports.flatMap(entry => entry.entries.flatMap(({ moduleRequest }) => moduleRequest?.value ?? []))
  ]
  for (const name of imported) {
    const target = name.startsWith('.') ? relative('.', resolve(dirname(file), name)) : name
    expect(allowed.some(folder => target === folder || target.startsWith(folder + '/')), `import of ${name}`).toBe(true)
  }
})

test.each(files)('%s uses neither the wall clock nor unseeded chance', file => {
  expect(readFileSync(file, 'utf8')).not.toMatch(/Math\s*\.\s*random|\bDate\b/)
})
