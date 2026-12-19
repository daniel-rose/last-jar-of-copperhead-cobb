import de from './de.json'
import en from './en.json'

export type TextKey = keyof typeof en
export type Language = 'en' | 'de'

const texts: Record<Language, Partial<Record<TextKey, string>>> = { en, de }

/** The first language the browser asks for that the game speaks, otherwise English. */
export function pickLanguage (wanted: readonly string[]): Language {
  for (const tag of wanted) {
    const language = tag.toLowerCase().split('-')[0]
    if (language === 'en' || language === 'de') return language
  }
  return 'en'
}

export function translate (language: Language, key: TextKey): string {
  return texts[language][key] ?? en[key]
}
