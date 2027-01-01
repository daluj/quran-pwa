// Shapes of the generated files in src/data/ (written by scripts/build-quran-data.ts).

export const TRANSLATION_LANGUAGES = {
  en: 'English',
  es: 'Español',
} as const

export type TranslationLanguage = keyof typeof TRANSLATION_LANGUAGES

export interface Verse {
  surah: number
  ayah: number
  /** "surah:ayah", e.g. "2:255" */
  key: string
  textArabic: string
  /** Arabic without diacritics, normalized for search */
  textArabicPlain: string
  translations: Record<TranslationLanguage, string>
}

export interface Surah {
  number: number
  verseCount: number
  /** Whether the surah header shows the Bismillah (all except 1 and 9). */
  bismillah: boolean
}

/** A prayer topic or collection created on first launch (src/data/default-lists.json). */
export interface DefaultList {
  type: 'prayer' | 'collection'
  name: string
  /** Verse keys in list order. */
  verses: string[]
}

export const GLOSS_STATUSES = ['draft', 'needs-review', 'reviewed'] as const

/** The meaning of a vocabulary entry, edited by hand in data/curated/vocabulary.json. */
export interface Gloss {
  /** 1 to 4 words, or `GLOSS_PLACEHOLDER` until someone writes it. */
  primary: string
  senses: string[]
  /** Only a person sets `reviewed`. */
  status: (typeof GLOSS_STATUSES)[number]
}

export const GLOSS_PLACEHOLDER = 'TODO'

/** One word to learn (src/data/vocabulary.json). Word references are "surah:ayah:word". */
export interface VocabularyEntry {
  /** `<pos>:<lemma>`, plus `#<suffix>` for splits. Stable; never derived from the rank. */
  id: string
  rank: number
  count: number
  lemma: string
  pos: 'N' | 'V' | 'P'
  root?: string
  gloss: Gloss
  /** The form taught first. */
  anchor: string
  examples: string[]
}

export interface QuranMeta {
  /** Content hash of the generated data; changes trigger a re-seed. */
  version: string
  verseCount: number
  surahCount: number
  bismillah: string
}
