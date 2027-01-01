import Dexie, { type EntityTable, type Table } from 'dexie'
import type { Surah, TranslationLanguage, Verse } from '../data/types'

export type ListType = 'prayer' | 'collection'

export interface List {
  id: string
  name: string
  type: ListType
  isDefault: boolean
  createdAt: number
  updatedAt: number
}

export interface ListItem {
  id: string
  listId: string
  verseKey: string
  position: number
  addedAt: number
}

export type BookmarkType = 'lastRead' | 'lastRecited'

export interface Bookmark {
  type: BookmarkType
  verseKey: string
  updatedAt: number
}

/**
 * One row per surah whose word audio the user downloaded (or has in a backup
 * but not on this device: `wanted`). The audio itself is in Cache Storage.
 */
export interface WordAudioDownload {
  surah: number
  status: 'complete' | 'partial' | 'wanted'
  /** Words saved on this device. */
  words: number
  bytes: number
  updatedAt: number
}

/** One row per daily item ticked on a day; only the current week (Sunday to Saturday) is kept. */
export interface DailyTick {
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string
  itemId: string
}

/** The scheduler's memory of one word, with dates as epoch milliseconds so it fits in a backup. */
export interface CardMemory {
  cardId: string | number
  stability: number
  /** Only some of the scheduler's models have it. */
  stabilityFast?: number
  difficulty: number
  state: number
  scheduleStatus: string
  lastReviewAt: number | null
  reps: number
  lapses: number
  scheduledDays: number
  learningStep: number
}

/** A Learn word that has been studied; words without a row are still new. */
export interface LearnCard {
  /** The stable ID of a vocabulary entry. */
  entryId: string
  due: number
  memory: CardMemory
}

export type LearnRating = 'forgot' | 'good'

export interface LearnLogRow {
  n?: number
  entryId: string
  rating: LearnRating
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string
  reviewedAt: number
  /** The word's first rating: what counts towards the new words of the day. */
  first: boolean
}

export type ThemePreference = 'system' | 'light' | 'dark'

export interface Settings {
  theme: ThemePreference
  showTranslation: boolean
  /** Which translation verses show. */
  translationLanguage: TranslationLanguage
  /** Hide the Arabic and show only the translation (overrides showTranslation). Stored as before the Spanish translation, when it meant "English only". */
  englishOnly: boolean
  /** Quran feed shows only the verse number and text (no title line or actions). */
  readingMode: boolean
  /** Arabic font size in px */
  arabicFontSize: number
}

export type SettingKey = keyof Settings

export interface SettingRow<K extends SettingKey = SettingKey> {
  key: K
  value: Settings[K]
}

/** Internal bookkeeping (data version, one-time seeds); not part of exports. */
export interface MetaRow {
  key: string
  value: string
}

export const ARABIC_FONT_SIZE = { min: 20, max: 48, step: 2 }

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  showTranslation: true,
  translationLanguage: 'en',
  englishOnly: false,
  readingMode: false,
  arabicFontSize: 28,
}

export class QuranDB extends Dexie {
  verses!: EntityTable<Verse, 'key'>
  surahs!: EntityTable<Surah, 'number'>
  lists!: EntityTable<List, 'id'>
  listItems!: EntityTable<ListItem, 'id'>
  bookmarks!: EntityTable<Bookmark, 'type'>
  settings!: EntityTable<SettingRow, 'key'>
  meta!: EntityTable<MetaRow, 'key'>
  wordAudioDownloads!: EntityTable<WordAudioDownload, 'surah'>
  dailyTicks!: Table<DailyTick, [string, string]>
  learnCards!: EntityTable<LearnCard, 'entryId'>
  learnLog!: Table<LearnLogRow, number>

  constructor(name = 'quran-pwa') {
    super(name)
    this.version(1).stores({
      verses: '&key, surah, [surah+ayah]',
      surahs: '&number',
      lists: '&id, type, name',
      listItems: '&id, listId, verseKey, [listId+position], [listId+verseKey]',
      bookmarks: '&type',
      settings: '&key',
      meta: '&key',
    })
    // Adds the word audio downloads; every other table is unchanged.
    this.version(2).stores({ wordAudioDownloads: '&surah' })
    // Adds the daily checklist ticks (one row per item, so only today).
    this.version(3).stores({ dailyChecks: '&itemId' })
    // One row per item per day, to keep the week. The version 3 rows are today's ticks.
    this.version(4)
      .stores({ dailyTicks: '&[date+itemId], date', dailyChecks: null })
      .upgrade(async (tx) => {
        const old = await tx.table<{ itemId: string; date: string }>('dailyChecks').toArray()
        await tx.table('dailyTicks').bulkPut(old.map(({ date, itemId }) => ({ date, itemId })))
      })
    // Adds the Learn progress: one card per studied word and a log of every rating.
    this.version(5).stores({ learnCards: '&entryId', learnLog: '++n, date' })
  }
}

export const db = new QuranDB()
