import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { VocabularyEntry } from '../src/data/types'
import { BackupError, createBackup, restoreBackup, validateBackup } from '../src/db/backup'
import { QuranDB, type LearnCard } from '../src/db/db'
import { getProgress, rateWord, undoRating } from '../src/db/learn'
import { loadScheduler } from '../src/features/learn/scheduler'
import {
  buildQueue,
  exampleFor,
  LEARN_AHEAD_MS,
  NEW_PER_DAY,
  nextWord,
  recogniseOptions,
} from '../src/features/learn/session'
import { VOCABULARY } from '../src/features/learn/vocabulary'

const NOON = new Date(2027, 0, 1, 12).getTime()
const TODAY = '2027-01-01'
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

let databases: QuranDB[] = []
function database() {
  const db = new QuranDB(`learn-${crypto.randomUUID()}`)
  databases.push(db)
  return db
}
afterEach(async () => {
  await Promise.all(databases.map((db) => db.delete()))
  databases = []
})

const [first, second] = [VOCABULARY[0]!.id, VOCABULARY[1]!.id]

describe('scheduler', () => {
  it('brings a new word back after 10 minutes, or 1 if forgotten, then after days', async () => {
    const schedule = await loadScheduler()
    const good = schedule(undefined, 'good', NOON)
    const forgot = schedule(undefined, 'forgot', NOON)
    expect([good.due - NOON, forgot.due - NOON]).toEqual([10 * MINUTE, MINUTE])
    const again = schedule(good, 'good', good.due)
    expect(again.due - good.due).toBeGreaterThanOrEqual(DAY)
    expect(again.memory.scheduleStatus).toBe('review')
  })
})

describe('queue', () => {
  const card = (entryId: string, due: number, scheduleStatus = 'review'): LearnCard => ({
    entryId,
    due,
    memory: { scheduleStatus } as LearnCard['memory'],
  })

  it('puts due words first, then new ones by rank, up to the daily limit', () => {
    const queue = buildQueue(VOCABULARY, [card(second, NOON - 1)], 0, NOON)
    expect(nextWord(queue)).toMatchObject({ entry: { id: second }, isNew: false })
    expect(queue.fresh.map((e) => e.id)).toEqual(
      VOCABULARY.filter((e) => e.id !== second).slice(0, NEW_PER_DAY).map((e) => e.id),
    )
    expect(buildQueue(VOCABULARY, [], NEW_PER_DAY, NOON).fresh).toEqual([])
    expect(buildQueue(VOCABULARY, [], NEW_PER_DAY + 2, NOON).fresh).toEqual([])
  })

  it('shows a learning word early only when nothing else is left, and never a review', () => {
    const cards = [card(first, NOON + MINUTE, 'learning'), card(second, NOON + MINUTE)]
    const queue = buildQueue(VOCABULARY, cards, NEW_PER_DAY, NOON)
    expect(queue.soon.map((e) => e.id)).toEqual([first])
    expect(nextWord(queue)?.entry.id).toBe(first)
    expect(buildQueue(VOCABULARY, cards, NEW_PER_DAY, NOON - LEARN_AHEAD_MS).soon).toEqual([])
  })

  it('changes the example verse each time', () => {
    const entry = VOCABULARY[0]!
    expect(exampleFor(entry, 0)).not.toBe(exampleFor(entry, 1))
    expect(exampleFor(entry, entry.examples.length)).toBe(exampleFor(entry, 0))
  })
})

describe('recognise options', () => {
  const written = (meanings: string[]) =>
    meanings.map((primary, i) => ({ ...VOCABULARY[i]!, gloss: { primary, senses: [], status: 'draft' } })) as VocabularyEntry[]

  it('is skipped until four different meanings exist', () => {
    const entries = written(['from', 'God', 'no', 'no', 'TODO'])
    expect(recogniseOptions(entries[0]!, entries)).toBeUndefined()
    const placeholder = written(['TODO', 'a', 'b', 'c', 'd'])
    expect(recogniseOptions(placeholder[0]!, placeholder)).toBeUndefined()
  })

  it('offers four different meanings, one of them right', () => {
    const entries = written(['from', 'God', 'no', 'in', 'that', 'TODO'])
    const options = recogniseOptions(entries[0]!, entries)!
    expect(options).toHaveLength(4)
    expect(new Set(options).size).toBe(4)
    expect(options.filter((o) => o === 'from')).toHaveLength(1)
    expect(options).not.toContain('TODO')
  })
})

describe('progress', () => {
  it('saves the card and the log together', async () => {
    const db = database()
    await rateWord(first, 'good', NOON, db)
    await rateWord(first, 'good', NOON + 10 * MINUTE, db)
    expect(await db.learnCards.count()).toBe(1)
    expect((await db.learnLog.toArray()).map((r) => r.first)).toEqual([true, false])
    expect((await getProgress(TODAY, db)).introducedToday).toBe(1)
    expect((await getProgress('2027-01-02', db)).introducedToday).toBe(0)
  })

  it('saves neither when the log fails', async () => {
    const db = database()
    vi.spyOn(db.learnLog, 'add').mockRejectedValueOnce(new Error('disk full'))
    await expect(rateWord(first, 'good', NOON, db)).rejects.toThrow()
    expect([await db.learnCards.count(), await db.learnLog.count()]).toEqual([0, 0])
  })

  it('takes a rating back', async () => {
    const db = database()
    const one = await rateWord(first, 'good', NOON, db)
    const before = await db.learnCards.get(first)
    const two = await rateWord(first, 'forgot', NOON + MINUTE, db)
    await undoRating(two, db)
    expect(await db.learnCards.get(first)).toEqual(before)
    expect(await db.learnLog.count()).toBe(1)
    await undoRating(one, db)
    expect([await db.learnCards.count(), await db.learnLog.count()]).toEqual([0, 0])
  })

  it('survives the upgrade from version 4', async () => {
    const name = `learn-upgrade-${crypto.randomUUID()}`
    const { default: Dexie } = await import('dexie')
    const old = new Dexie(name)
    old.version(4).stores({ bookmarks: '&type', dailyTicks: '&[date+itemId], date' })
    await old.table('bookmarks').put({ type: 'lastRead', verseKey: '2:255', updatedAt: 1 })
    old.close()
    const db = new QuranDB(name)
    databases.push(db)
    expect(await db.bookmarks.get('lastRead')).toMatchObject({ verseKey: '2:255' })
    expect(await db.learnCards.count()).toBe(0)
  })
})

describe('backups', () => {
  const exists = () => true
  const roundTrip = async (db: QuranDB) => validateBackup(JSON.parse(JSON.stringify(await createBackup(db))), exists)

  it('carries the progress to another device', async () => {
    const [from, to] = [database(), database()]
    await rateWord(first, 'good', NOON, from)
    await restoreBackup(await roundTrip(from), to)
    expect(await to.learnCards.toArray()).toEqual(await from.learnCards.toArray())
    expect(await to.learnLog.count()).toBe(1)
  })

  it('keeps the progress when the backup has none', async () => {
    const db = database()
    const old = await roundTrip(database())
    delete old.learn
    await rateWord(first, 'good', NOON, db)
    await restoreBackup(validateBackup(JSON.parse(JSON.stringify(old)), exists), db)
    expect(await db.learnCards.count()).toBe(1)
  })

  it.each([
    ['not an object', 5],
    ['a card without memory', { cards: [{ entryId: first, due: 1 }], log: [] }],
    ['a bad rating', { cards: [], log: [{ entryId: first, rating: 'easy', date: TODAY, reviewedAt: 1, first: true }] }],
  ])('rejects %s', async (_, learn) => {
    const backup = JSON.parse(JSON.stringify(await createBackup(database())))
    expect(() => validateBackup({ ...backup, learn }, exists)).toThrow(BackupError)
  })
})
