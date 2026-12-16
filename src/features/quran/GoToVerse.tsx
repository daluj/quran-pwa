import { useLiveQuery } from 'dexie-react-hooks'
import { ListOrdered } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '../../components/Dialog'
import { buttonStyles } from '../../components/buttonStyles'
import { db } from '../../db/db'
import { resolveVerseTarget } from './feed'

interface GoToVerseProps {
  /** Surah preselected in the picker (the one at the top of the feed). */
  currentSurah?: number
}

/**
 * Header button + sheet to jump to a surah and verse by number. Below `lg`
 * the sidebar's "go to 2:255" box isn't there, so this is the way to do it.
 */
export function GoToVerse({ currentSurah }: GoToVerseProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Go to surah and verse"
        className="rounded-full p-2 transition-colors hover:bg-hover lg:hidden"
      >
        <ListOrdered className="size-6" aria-hidden="true" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Go to verse">
        <GoToForm initialSurah={currentSurah ?? 1} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  )
}

function GoToForm({ initialSurah, onDone }: { initialSurah: number; onDone: () => void }) {
  const navigate = useNavigate()
  const surahs = useLiveQuery(() => db.surahs.orderBy('number').toArray(), [])
  const [surah, setSurah] = useState(String(initialSurah))
  const [ayah, setAyah] = useState('1')
  const [error, setError] = useState<string>()
  const surahId = useId()
  const ayahId = useId()
  const errorId = useId()

  const verseCount = surahs?.find((s) => s.number === Number(surah))?.verseCount

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!surahs) return
    const target = resolveVerseTarget(surah, ayah.trim(), surahs)
    if (!target.ok) {
      setError(target.message)
      return
    }
    onDone()
    navigate(`/quran/${surah}/${Number(ayah)}`)
  }

  const field = 'w-full rounded-xl border border-border bg-transparent px-3 py-2 text-[15px] outline-none focus:border-accent'

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 px-4 py-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={surahId} className="text-sm font-bold">
          Surah
        </label>
        <select
          id={surahId}
          value={surah}
          onChange={(e) => {
            setSurah(e.target.value)
            setError(undefined)
          }}
          className={`${field} bg-bg`}
        >
          {surahs?.map((s) => (
            <option key={s.number} value={s.number}>
              Surah {s.number}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={ayahId} className="text-sm font-bold">
          Verse{verseCount ? ` (1–${verseCount})` : ''}
        </label>
        <input
          id={ayahId}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={ayah}
          onChange={(e) => {
            setAyah(e.target.value)
            setError(undefined)
          }}
          onFocus={(e) => e.target.select()}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={field}
        />
        {error && (
          <p id={errorId} role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
      <button type="submit" disabled={!surahs} className={buttonStyles.primary}>
        Go
      </button>
    </form>
  )
}
