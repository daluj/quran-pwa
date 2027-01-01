# Requirements: Learn — First Study Session

## Scope

A **Learn** tab to study the 57 entries of phase 17 with spaced repetition,
offline, with progress that survives updates and moves with a backup.

### Included

| Area | Behaviour |
| --- | --- |
| Tab | "Learn" (`/learn`), fifth item in the navigation, lazy-loaded. Shows due and new counts and a Start button |
| Session | Due cards first, then new ones in rank order, at most 5 new per local day. Ends with a plain "done for now" |
| New card | **Meet** (word, audio, meaning, verse), **recognise** (pick the meaning among 4), **recall** |
| Review | **Recall**: word, then "Show meaning", then **Forgot** or **Got it** |
| Undo | Reverts the last rating of the current session (card and log) |
| Card | Anchor word in Arabic with audio, meaning, one example verse with the translation, link to it in the feed |
| Meaning label | `TODO`: "No meaning yet". Any other unreviewed meaning: "Draft meaning" |
| Storage | Dexie version 5: `learnCards` and `learnLog`, written in one transaction |
| Backups | Include Learn progress; a backup without it keeps the current progress |
| Offline audio | The 57 anchor words are saved when Learn is opened with a connection |
| Translation credit | "Unknown source" instead of the made-up example details |

### Not included

- Arabic script lessons (phase 19), units past 50 and affix cards (phase 20).
- Word list, statistics, forecast (phase 21); pace or retention settings (phase 22).
- Writing meanings: the owner edits `data/curated/vocabulary.json`.
- Streaks, points, rewards, reminders.

## Decisions

- **Whole phase in one pull request** (owner).
- **`ts-fsrs` 6.0.1** (owner; MIT, depends on `@open-spaced-repetition/srs-kit`),
  used only through `src/features/learn/scheduler.ts`. It requires Node 24:
  `engines` is updated, and the owner sets `NODE_VERSION=24` in Cloudflare
  Pages before merging.
- **Two ratings:** Forgot = FSRS `Again`, Got it = `Good`.
- **The FSRS-6 model, not the library's default FSRS-7**, with learning steps of
  1 and 10 minutes. With the default a new word's first "Got it" put it away for
  almost 5 days; with FSRS-6 it returns after 10 minutes, then 2 days.
- **Learning cards can come back early.** When nothing else is left, one due
  within 20 minutes is shown, so the session doesn't end with it pending.
- **Nothing is saved until the first recall rating**, so leaving during meet or
  recognise leaves the word new.
- **Recognise needs 4 different written meanings** (the answer and 3 others).
  With fewer, the step is skipped: choosing between `TODO`s tests nothing.
- **Placeholder words are studied too** (owner accepted `TODO` on cards). Their
  progress is about the Arabic word and verse only.
- **5 new entries a day**, counted from the log by local date. Not a setting yet.
- **Cards are keyed by the stable entry ID.** Progress for an ID the app no
  longer has is kept and ignored.
- **Backup format stays 1**, with an optional `learn` field, so older and newer
  files load both ways. Restoring a file with `learn` replaces the progress.
- **Learn audio has its own cache** (`learn-audio`), so removing a downloaded
  surah doesn't delete these words.
- **The card always shows Arabic and the translation** in the chosen language,
  whatever the "only show translation" and "show translation" settings say.
- **English translation source unknown** (owner). Nothing is invented; finding
  or replacing it stays pending.

## Context

- [mission.md](../mission.md): personal use, private, no gamification.
  [tech-stack.md](../tech-stack.md).
- Data: `src/data/vocabulary.json` ([phase 17](../2027-01-01-vocabulary-data/)).
- Patterns: `src/db/dailyTicks.ts`, `features/daily/useToday.ts`, `db/backup.ts`,
  `lib/wordAudio.ts`, `lib/wordAudioDownloads.ts`, `components/layout/nav.ts`.
