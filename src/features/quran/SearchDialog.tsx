import { useLiveQuery } from 'dexie-react-hooks'
import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '../../components/Dialog'
import { db } from '../../db/db'
import { parseReference } from '../../lib/reference'

/**
 * Header button + sheet with the same search box as the desktop sidebar (which
 * is hidden below `lg`): a reference like "2:255" goes straight to the verse,
 * anything else opens Explore with that text.
 */
export function SearchDialog() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search or go to verse"
        className="rounded-full p-2 transition-colors hover:bg-hover lg:hidden"
      >
        <Search className="size-6" aria-hidden="true" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Search or go to verse">
        <SearchForm onDone={() => setOpen(false)} />
      </Dialog>
    </>
  )
}

function SearchForm({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate()
  const surahs = useLiveQuery(() => db.surahs.orderBy('number').toArray(), [])
  const [query, setQuery] = useState('')

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const q = query.trim()
    const reference = surahs ? parseReference(q, surahs) : undefined
    onDone()
    // Out-of-range references open Explore, which explains what's wrong.
    navigate(reference?.kind === 'ok' ? reference.path : q ? `/explore?q=${encodeURIComponent(q)}` : '/explore')
  }

  return (
    <form role="search" onSubmit={onSubmit} className="px-4 py-4">
      <label className="flex h-11 items-center gap-3 rounded-full border border-border bg-surface px-4 focus-within:border-accent focus-within:bg-bg">
        <Search className="size-4 text-muted" aria-hidden="true" />
        <span className="sr-only">Search the Quran</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search or go to 2:255"
          enterKeyHint="search"
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted"
        />
      </label>
    </form>
  )
}
