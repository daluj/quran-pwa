// What to study next, and what to show with it. Pure, so it can be unit tested.
import { GLOSS_PLACEHOLDER, type VocabularyEntry } from '../../data/types'
import type { LearnCard } from '../../db/db'

export const NEW_PER_DAY = 5
/** A card still in its learning steps may come this early when nothing else is left. */
export const LEARN_AHEAD_MS = 20 * 60 * 1000
const OPTIONS = 4

export interface Queue {
  /** Due now, oldest first. */
  due: VocabularyEntry[]
  /** New words still allowed today, by rank. */
  fresh: VocabularyEntry[]
  /** In learning steps and due shortly. */
  soon: VocabularyEntry[]
}

export function buildQueue(
  entries: VocabularyEntry[],
  cards: LearnCard[],
  introducedToday: number,
  now: number,
): Queue {
  const byId = new Map(cards.map((c) => [c.entryId, c]))
  const dueAt = (e: VocabularyEntry) => byId.get(e.id)!.due
  const studied = entries.filter((e) => byId.has(e.id)).sort((a, b) => dueAt(a) - dueAt(b))
  const learning = (e: VocabularyEntry) => ['learning', 'relearning'].includes(byId.get(e.id)!.memory.scheduleStatus)
  return {
    due: studied.filter((e) => dueAt(e) <= now),
    fresh: entries.filter((e) => !byId.has(e.id)).slice(0, Math.max(0, NEW_PER_DAY - introducedToday)),
    soon: studied.filter((e) => dueAt(e) > now && dueAt(e) <= now + LEARN_AHEAD_MS && learning(e)),
  }
}

export interface NextWord {
  entry: VocabularyEntry
  isNew: boolean
}

export function nextWord({ due, fresh, soon }: Queue): NextWord | undefined {
  if (due[0]) return { entry: due[0], isNew: false }
  if (fresh[0]) return { entry: fresh[0], isNew: true }
  return soon[0] && { entry: soon[0], isNew: false }
}

export function meaningText({ gloss }: VocabularyEntry): string {
  return [gloss.primary, ...gloss.senses].join('; ')
}

export const hasMeaning = (entry: VocabularyEntry) => entry.gloss.primary !== GLOSS_PLACEHOLDER

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

/** Four meanings with one right answer, or undefined while too few meanings are written to ask. */
export function recogniseOptions(
  entry: VocabularyEntry,
  entries: VocabularyEntry[],
  random: () => number = Math.random,
): string[] | undefined {
  if (!hasMeaning(entry)) return undefined
  const answer = meaningText(entry)
  const others = [...new Set(entries.filter(hasMeaning).map(meaningText))].filter((m) => m !== answer)
  if (others.length < OPTIONS - 1) return undefined
  return shuffle([answer, ...shuffle(others, random).slice(0, OPTIONS - 1)], random)
}

/** A different example each time the word comes back. */
export function exampleFor(entry: VocabularyEntry, reps: number): string {
  return entry.examples[reps % entry.examples.length]!
}
