import { Volume2 } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router'
import type { TranslationLanguage, Verse, VocabularyEntry } from '../../data/types'
import { forDisplay } from '../../lib/arabic'
import { playWord, usePlayingWord } from '../../lib/wordAudio'
import { splitWords } from '../../lib/words'
import { hasMeaning, meaningText } from './session'
import { parseWordRef } from './vocabulary'

/** The word as taught: the form found in its anchor verse, with that form's audio. */
export function TaughtWord({ entry, verses }: { entry: VocabularyEntry; verses: Map<string, Verse> }) {
  const { verseKey, position } = parseWordRef(entry.anchor)
  const playing = usePlayingWord(verseKey) === position
  const word = splitWords(verses.get(verseKey)!.textArabic)[position - 1]!
  return (
    <div className="flex items-center justify-center gap-4 py-6">
      <p lang="ar" dir="rtl" className="font-[family-name:var(--font-quran)] text-5xl leading-[2]">
        {forDisplay(word)}
      </p>
      <button
        type="button"
        onClick={() => playWord(verseKey, position)}
        aria-label="Play the word"
        aria-pressed={playing}
        className={`rounded-full border border-border p-3 hover:bg-hover ${playing ? 'word-playing' : ''}`}
      >
        <Volume2 className="size-6" aria-hidden="true" />
      </button>
    </div>
  )
}

export function Meaning({ entry }: { entry: VocabularyEntry }) {
  const label = !hasMeaning(entry) ? 'No meaning yet' : entry.gloss.status !== 'reviewed' ? 'Draft meaning' : 'Meaning'
  return (
    <div className="text-center">
      <p className="text-sm text-muted">{label}</p>
      {hasMeaning(entry) && <p className="text-2xl font-bold">{meaningText(entry)}</p>}
    </div>
  )
}

/** A verse that uses the word (highlighted), with the translation and a way into the feed. */
export function Example({
  wordRef,
  verses,
  language,
}: {
  wordRef: string
  verses: Map<string, Verse>
  language: TranslationLanguage
}) {
  const { verseKey, surah, ayah, position } = parseWordRef(wordRef)
  const verse = verses.get(verseKey)!
  return (
    <figure className="mt-5 border-t border-border pt-3">
      <p lang="ar" className="quran-text">
        {splitWords(verse.textArabic).map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            {i + 1 === position ? <mark className="word-playing rounded text-inherit">{forDisplay(word)}</mark> : forDisplay(word)}
          </Fragment>
        ))}
      </p>
      <p lang={language} className="mt-1 text-[15px] leading-relaxed">
        {verse.translations[language]}
      </p>
      <figcaption className="mt-2 text-sm">
        <Link to={`/quran/${surah}/${ayah}`} className="font-bold text-accent hover:underline">
          Open {verseKey} in Quran
        </Link>
      </figcaption>
    </figure>
  )
}
