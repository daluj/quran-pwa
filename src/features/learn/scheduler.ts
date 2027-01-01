// The only module that knows the scheduling library.
import { DefaultScheduler, Rating } from 'ts-fsrs'
import type { CardMemory, LearnRating } from '../../db/db'

export interface Scheduled {
  due: number
  memory: CardMemory
}

export type Schedule = (previous: Scheduled | undefined, rating: LearnRating, now: number) => Scheduled

async function create(): Promise<Schedule> {
  // FSRS-6, not the library's default model: with that one a new word's first "Got it" put it away for days.
  const scheduler = await DefaultScheduler({
    version: 'FSRS-6',
    learningSteps: ['1m', '10m'],
    relearningSteps: ['10m'],
  })

  type Card = Parameters<typeof scheduler.review>[0]['card']

  return (previous, rating, now) => {
    const at = new Date(now)
    // The stored card is the library's own, with its dates as numbers.
    const card = previous
      ? ({
          ...previous.memory,
          dueAt: new Date(previous.due),
          lastReviewAt: previous.memory.lastReviewAt === null ? null : new Date(previous.memory.lastReviewAt),
        } as Card)
      : scheduler.newCard({ now: at })
    const grade = rating === 'good' ? Rating.Good : Rating.Again
    const { dueAt, lastReviewAt, ...memory } = scheduler.review({ card, grade, now: at }).card
    return { due: dueAt.getTime(), memory: { ...memory, lastReviewAt: lastReviewAt?.getTime() ?? null } }
  }
}

let schedule: Promise<Schedule> | undefined

export function loadScheduler(): Promise<Schedule> {
  return (schedule ??= create())
}
