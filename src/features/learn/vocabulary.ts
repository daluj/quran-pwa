import type { VocabularyEntry } from '../../data/types'
import data from '../../data/vocabulary.json'
import { wordAudioUrl } from '../../lib/words'

export const VOCABULARY = data as VocabularyEntry[]

/** "surah:ayah:word" as a verse key and a 1-based word position. */
export function parseWordRef(ref: string): { verseKey: string; surah: number; ayah: number; position: number } {
  const [surah, ayah, position] = ref.split(':').map(Number) as [number, number, number]
  return { verseKey: `${surah}:${ayah}`, surah, ayah, position }
}

export const ANCHOR_AUDIO_URLS = VOCABULARY.map((entry) => {
  const { surah, ayah, position } = parseWordRef(entry.anchor)
  return wordAudioUrl(surah, ayah, position)
})

export const VERSE_KEYS = [
  ...new Set(VOCABULARY.flatMap((e) => [e.anchor, ...e.examples].map((ref) => parseWordRef(ref).verseKey))),
]
