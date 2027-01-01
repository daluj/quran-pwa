// Build src/data/*.json from the raw files in data/raw/ and the hand-written meanings in data/curated/.
// Run with `npm run data` (also runs before every `npm run build`).
// Exits with a non-zero code if validation fails.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GLOSS_PLACEHOLDER } from '../src/data/types.ts'
import { buildDataset, toJsonLines } from './quran-data.ts'
import { addGlosses, buildEntries, checkAlignment, parseMorphology, reviewSheet } from './vocabulary.ts'

// How many of the most frequent units get an entry.
const VOCABULARY_UNITS = 50

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const rawDir = join(root, 'data', 'raw')
const outDir = join(root, 'src', 'data')
const curatedDir = join(root, 'data', 'curated')

try {
  const { verses, surahs, meta } = buildDataset(
    readFileSync(join(rawDir, 'quran-uthmani.txt'), 'utf8'),
    {
      en: readFileSync(join(rawDir, 'en.translation.txt'), 'utf8'),
      es: readFileSync(join(rawDir, 'es.translation.txt'), 'utf8'),
    },
  )

  const words = parseMorphology(readFileSync(join(rawDir, 'quran-morphology.txt'), 'utf8'))
  const exceptions = new Set<string>(JSON.parse(readFileSync(join(outDir, 'word-audio-exceptions.json'), 'utf8')))
  checkAlignment(words, verses, exceptions)
  const vocabulary = addGlosses(
    buildEntries(words, verses, exceptions, VOCABULARY_UNITS),
    readFileSync(join(curatedDir, 'vocabulary.json'), 'utf8'),
  )

  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'verses.json'), toJsonLines(verses))
  writeFileSync(join(outDir, 'surahs.json'), toJsonLines(surahs))
  writeFileSync(join(outDir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`)

  writeFileSync(join(outDir, 'vocabulary.json'), toJsonLines(vocabulary))
  writeFileSync(join(curatedDir, 'vocabulary-review.md'), reviewSheet(vocabulary, verses))

  const placeholders = vocabulary.filter((e) => e.gloss.primary === GLOSS_PLACEHOLDER).length
  console.log(`Vocabulary OK: ${vocabulary.length} entries, ${placeholders} meanings still ${GLOSS_PLACEHOLDER}`)
  console.log(`Quran data OK: ${meta.verseCount} verses, ${meta.surahCount} surahs, version ${meta.version}`)
} catch (error) {
  console.error('\nQuran data build FAILED\n')
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
