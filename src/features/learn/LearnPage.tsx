import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { buttonStyles } from '../../components/buttonStyles'
import { DataGate } from '../../components/DataGate'
import { Header } from '../../components/layout/Header'
import type { Verse } from '../../data/types'
import { db, type LearnRating } from '../../db/db'
import { getProgress, rateWord, undoRating, type UndoStep } from '../../db/learn'
import { useSettings } from '../../db/settings'
import { saveLearnAudio } from '../../lib/learnAudio'
import { stopWord } from '../../lib/wordAudio'
import { useToday } from '../daily/useToday'
import { WordAudioNotice } from '../quran/WordAudioNotice'
import { buildQueue, exampleFor, meaningText, nextWord, recogniseOptions, type NextWord } from './session'
import { ANCHOR_AUDIO_URLS, VERSE_KEYS, VOCABULARY } from './vocabulary'
import { Example, Meaning, TaughtWord } from './WordCard'

export function LearnPage() {
  return (
    <>
      <Header />
      <DataGate>
        <Learn />
      </DataGate>
      <WordAudioNotice />
    </>
  )
}

type Step = 'meet' | 'recognise' | 'recall'

/** The word on screen. `reps` picks its example verse; `options` are fixed when the word comes up. */
interface Current extends NextWord {
  step: Step
  reps: number
  options: string[] | undefined
}

async function readNext(today: string): Promise<Current | undefined> {
  const { cards, introducedToday } = await getProgress(today)
  const next = nextWord(buildQueue(VOCABULARY, cards, introducedToday, Date.now()))
  if (!next) return undefined
  return {
    ...next,
    step: next.isNew ? 'meet' : 'recall',
    reps: cards.find((c) => c.entryId === next.entry.id)?.memory.reps ?? 0,
    options: next.isNew ? recogniseOptions(next.entry, VOCABULARY) : undefined,
  }
}

function Learn() {
  const today = useToday()
  const { translationLanguage } = useSettings()
  const verses = useLiveQuery(async () => {
    const found = await db.verses.bulkGet(VERSE_KEYS)
    return new Map(found.filter((v): v is Verse => v !== undefined).map((v) => [v.key, v]))
  })
  // Words fall due while the page is open, without any change in the database.
  const [minute, setMinute] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setMinute((m) => m + 1), 60_000)
    return () => clearInterval(timer)
  }, [])
  const counts = useLiveQuery(async () => {
    const { cards, introducedToday } = await getProgress(today)
    const { due, fresh, soon } = buildQueue(VOCABULARY, cards, introducedToday, Date.now())
    return { due: due.length + soon.length, fresh: fresh.length }
  }, [today, minute])

  // `null` is the overview; `undefined` a finished session.
  const [current, setCurrent] = useState<Current | null | undefined>(null)
  const [history, setHistory] = useState<UndoStep[]>([])
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    void saveLearnAudio(ANCHOR_AUDIO_URLS)
  }, [])

  /** One database change at a time: a double tap must not rate the next word. */
  async function exclusively(action: () => Promise<void>) {
    if (busy.current) return
    busy.current = true
    setFailed(false)
    try {
      await action()
    } catch {
      setFailed(true)
    } finally {
      busy.current = false
    }
  }

  const start = () => exclusively(async () => setCurrent(await readNext(today)))

  const rate = (rating: LearnRating) =>
    exclusively(async () => {
      if (!current) return
      stopWord()
      const done = await rateWord(current.entry.id, rating)
      setHistory((steps) => [...steps, done])
      setCurrent(await readNext(today))
    })

  const undo = () =>
    exclusively(async () => {
      const last = history.at(-1)
      if (!last) return
      stopWord()
      await undoRating(last)
      setHistory((steps) => steps.slice(0, -1))
      const entry = VOCABULARY.find((e) => e.id === last.entryId)!
      setCurrent({
        entry,
        isNew: !last.previous,
        step: 'recall',
        reps: last.previous?.memory.reps ?? 0,
        options: undefined,
      })
    })

  if (!verses || !counts) return null

  const failure = failed && (
    <p role="alert" className="text-center text-sm text-red-600 dark:text-red-400">
      That couldn't be saved. Nothing changed; try again.
    </p>
  )

  const undoButton = history.length > 0 && (
    <button type="button" onClick={() => void undo()} className={buttonStyles.secondary}>
      Undo last answer
    </button>
  )

  if (!current) {
    const nothing = counts.due + counts.fresh === 0
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-10 text-center">
        {current === undefined && <p className="text-xl font-bold">Done for now</p>}
        <dl className="flex gap-10">
          <Count label="Due" value={counts.due} />
          <Count label="New" value={counts.fresh} />
        </dl>
        {nothing ? (
          <p className="text-muted">Nothing to study right now.</p>
        ) : (
          <button type="button" onClick={() => void start()} className={buttonStyles.primary}>
            Start
          </button>
        )}
        {undoButton}
        {failure}
      </div>
    )
  }

  return (
    <div className="px-4 py-3">
      <StudyCard
        // A new key resets what was revealed or picked.
        key={`${current.entry.id}:${current.step}:${history.length}`}
        current={current}
        verses={verses}
        language={translationLanguage}
        onStep={(step) => setCurrent({ ...current, step })}
        onRate={(rating) => void rate(rating)}
      />
      {failure}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {undoButton}
        <button
          type="button"
          onClick={() => {
            stopWord()
            setCurrent(null)
          }}
          className={buttonStyles.secondary}
        >
          Stop
        </button>
      </div>
    </div>
  )
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-3xl font-bold">{value}</dd>
    </div>
  )
}

const STEP_TITLES: Record<Step, string> = {
  meet: 'Meet a new word',
  recognise: 'Which meaning is it?',
  recall: 'Do you remember it?',
}

function StudyCard({
  current: { entry, step, reps, options },
  verses,
  language,
  onStep,
  onRate,
}: {
  current: Current
  verses: Map<string, Verse>
  language: ReturnType<typeof useSettings>['translationLanguage']
  onStep: (step: Step) => void
  onRate: (rating: LearnRating) => void
}) {
  const [shown, setShown] = useState(false)
  const [picked, setPicked] = useState<string>()
  const heading = useRef<HTMLHeadingElement>(null)
  // Move focus to each new card, so keyboard and screen reader users hear it.
  useEffect(() => heading.current?.focus(), [])

  const answer = meaningText(entry)
  const example = <Example wordRef={exampleFor(entry, reps)} verses={verses} language={language} />

  return (
    <section aria-labelledby="learn-step">
      <h2 id="learn-step" ref={heading} tabIndex={-1} className="text-center text-sm font-bold text-muted outline-none">
        {STEP_TITLES[step]}
      </h2>
      <TaughtWord entry={entry} verses={verses} />

      {step === 'meet' && (
        <>
          <Meaning entry={entry} />
          {example}
          <Actions>
            <button type="button" onClick={() => onStep(options ? 'recognise' : 'recall')} className={buttonStyles.primary}>
              Continue
            </button>
          </Actions>
        </>
      )}

      {step === 'recognise' && options && (
        <>
          <ul className="flex flex-col gap-2">
            {options.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  disabled={picked !== undefined}
                  onClick={() => setPicked(option)}
                  className={`w-full rounded-xl border px-4 py-3 text-left ${
                    picked !== undefined && option === answer ? 'border-accent font-bold' : 'border-border hover:bg-hover'
                  }`}
                >
                  {option}
                </button>
              </li>
            ))}
          </ul>
          <p role="status" className="mt-3 min-h-6 text-center font-bold">
            {picked === undefined ? '' : picked === answer ? 'Correct' : `Not quite: it means “${answer}”`}
          </p>
          {picked !== undefined && (
            <Actions>
              <button type="button" onClick={() => onStep('recall')} className={buttonStyles.primary}>
                Continue
              </button>
            </Actions>
          )}
        </>
      )}

      {step === 'recall' &&
        (shown ? (
          <>
            <Meaning entry={entry} />
            {example}
            <Actions>
              <button type="button" onClick={() => onRate('forgot')} className={buttonStyles.secondary}>
                Forgot
              </button>
              <button type="button" onClick={() => onRate('good')} className={buttonStyles.primary}>
                Got it
              </button>
            </Actions>
          </>
        ) : (
          <Actions>
            <button type="button" onClick={() => setShown(true)} className={buttonStyles.primary}>
              Show meaning
            </button>
          </Actions>
        ))}
    </section>
  )
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex justify-center gap-3">{children}</div>
}
