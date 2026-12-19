import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { pickLanguage } from '../src/text'
import de from '../src/text/de.json'
import en from '../src/text/en.json'

test('English and German have the same keys, and no text is empty', () => {
  expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort())
  for (const text of [...Object.values(en), ...Object.values(de)]) expect(text.trim()).not.toBe('')
})

test('every text the page asks for exists', () => {
  const page = readFileSync('index.html', 'utf8')
  const asked = [...page.matchAll(/data-(?:text|label)="([^"]*)"/g)].map(match => match[1]!)
  expect(asked.length).toBeGreaterThan(0)
  for (const key of asked) expect(Object.keys(en)).toContain(key)
})

test.each([
  [['de-AT', 'en'], 'de'],
  [['en-GB', 'de'], 'en'],
  [['fr', 'de-DE'], 'de'],
  [['fr-FR', 'es'], 'en'],
  [[], 'en']
])('a browser asking for %j gets %s', (wanted, language) => {
  expect(pickLanguage(wanted)).toBe(language)
})
