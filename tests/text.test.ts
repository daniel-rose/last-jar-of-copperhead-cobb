import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { maps } from '../src/maps'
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

test('every signpost and every named area on the maps has its text', () => {
  for (const map of Object.values(maps)) {
    for (const { id } of map.signs) expect(Object.keys(en)).toContain(`sign.${id}`)
    for (const name of ['woods', ...map.areas.map(area => area.name)]) expect(Object.keys(en)).toContain(`place.${name}`)
  }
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
