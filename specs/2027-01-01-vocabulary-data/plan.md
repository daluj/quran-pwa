# Plan: Vocabulary Data

## Group 1: Before any data

1. [x] **Owner:** decide the repository's visibility. Decided: it stays public
   (see `requirements.md`).
2. [x] **Owner approves the wording**, then update `specs/mission.md`: Primary
   Audience becomes the owner's personal use, with public release out of scope
   while licences are unconfirmed. Align the intro, README and the
   "before a public release" notes in `tech-stack.md`.
3. [x] Find the English word-by-word dataset in QUL. Record its name, URL,
   format, terms and a one-verse sample in `data/raw/SOURCES.md`. If it isn't
   available or the terms don't fit, stop and ask the owner about the fallback.

## Group 2: Raw data

The word-by-word translation was dropped on 2027-01-01 (no permission), which
removes tasks 3, 5 and 11 to 14 as first written.

4. [x] Add `data/raw/quran-morphology.txt` (pinned commit) and check its SHA-256.
6. [x] Credit it in `data/raw/SOURCES.md`.

## Group 3: Logic

Pure functions in `scripts/vocabulary.ts`, no file access, like `quran-data.ts`.

7. [x] Parse and validate the morphology (malformed rows fail the build).
8. [x] Ranking rules 1 to 5 and coverage (rule 6).
9. [x] Alignment check against `splitWords`. Any mismatch
   outside the exceptions list fails the build and names the verse.
10. [x] Splits, then anchors and examples.

## Group 4: Meanings

12. [x] `data/curated/vocabulary.json` with 57 placeholder meanings.
13. [x] Generate `data/curated/vocabulary-review.md`: rank, Arabic, count, meaning, status and three verse
    references. CI checks it isn't stale.

## Group 5: Output

15. [x] `VocabularyEntry` type in `src/data/types.ts`.
16. [x] Write `src/data/vocabulary.json` from `npm run data`, one entry per line. Fail if an entry has no meaning line, anchor or example.
17. [x] Confirm the version in `src/data/meta.json` is unchanged.

## Group 6: Tests

18. [x] `tests/vocabulary.test.ts` covering everything in `validation.md`.

## Group 7: Docs

19. [x] README (Data, Project structure), `tech-stack.md` (pipeline, `data/curated/`), CLAUDE.md (curated data, who may set `reviewed`, stable IDs).
20. [x] `src/data/sources.ts`: add the morphology source. Settings shows them from phase 18, when the data is first used.
21. [ ] Roadmap phase 17 checked off (waiting for CI); `CHANGELOG.md` `## Unreleased` done.
