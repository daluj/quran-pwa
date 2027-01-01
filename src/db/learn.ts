import { loadScheduler } from '../features/learn/scheduler'
import { localDateKey } from './dailyTicks'
import { db, type LearnCard, type LearnRating, type QuranDB } from './db'

/** What it takes to take one rating back. */
export interface UndoStep {
  entryId: string
  previous: LearnCard | undefined
  logRow: number
}

export async function getProgress(today: string, database: QuranDB = db) {
  return database.transaction('r', database.learnCards, database.learnLog, async () => ({
    cards: await database.learnCards.toArray(),
    introducedToday: await database.learnLog
      .where('date')
      .equals(today)
      .filter((row) => row.first)
      .count(),
  }))
}

/** Reschedule a word and log the rating: both are saved, or neither. */
export async function rateWord(
  entryId: string,
  rating: LearnRating,
  now = Date.now(),
  database: QuranDB = db,
): Promise<UndoStep> {
  // Loaded first: awaiting anything but the database would end the transaction.
  const schedule = await loadScheduler()
  return database.transaction('rw', database.learnCards, database.learnLog, async () => {
    const previous = await database.learnCards.get(entryId)
    await database.learnCards.put({ entryId, ...schedule(previous, rating, now) })
    const logRow = await database.learnLog.add({
      entryId,
      rating,
      date: localDateKey(new Date(now)),
      reviewedAt: now,
      first: previous === undefined,
    })
    return { entryId, previous, logRow }
  })
}

export async function undoRating({ entryId, previous, logRow }: UndoStep, database: QuranDB = db): Promise<void> {
  await database.transaction('rw', database.learnCards, database.learnLog, async () => {
    if (previous) await database.learnCards.put(previous)
    else await database.learnCards.delete(entryId)
    await database.learnLog.delete(logRow)
  })
}
