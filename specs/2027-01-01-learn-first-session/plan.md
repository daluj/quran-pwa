# Plan: Learn — First Study Session

## Group 1: Scheduler and data

1. [ ] Add `ts-fsrs` 6.0.1; `engines` to Node 24; `scheduler.ts` wrapping it (new card, rate, is due).
2. [ ] Dexie version 5: `learnCards`, `learnLog`; `src/db/learn.ts` (rate, undo) in one transaction each.

## Group 2: Session logic

3. [ ] Pure queue: due first, then up to 5 new a day by rank; short learning steps come back in the session.
4. [ ] Pure choice of recognise options and of the example verse.

## Group 3: UI

5. [ ] Lazy `/learn` route and navigation item.
6. [ ] Overview with counts; meet, recognise, recall; undo; end screen.
7. [ ] Card: word, audio, meaning label, verse with link.

## Group 4: Backups, audio, credit

8. [ ] `learn` in backup create, validate, summary and restore.
9. [ ] `learn-audio` cache, filled from Learn; the player reads it.
10. [ ] Honest English translation details in `sources.ts` and `SOURCES.md`.

## Group 5: Tests

11. [ ] Unit, database, backup, app and axe tests listed in `validation.md`.

## Group 6: Docs

12. [ ] README, `tech-stack.md`, `CLAUDE.md` (user tables, Node 24), roadmap, changelog.
