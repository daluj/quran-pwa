# Plan: Vocabulary Data

## Group 1: Before any data

1. [x] **Owner:** decide the repository's visibility. Decided: it stays public
   (see `requirements.md`).
2. [x] **Owner approves the wording**, then update `specs/mission.md`: Primary
   Audience becomes the owner's personal use, with public release out of scope
   while licences are unconfirmed. Align the intro, README and the
   "before a public release" notes in `tech-stack.md`.
3. [ ] Find the English word-by-word dataset in QUL. Record its name, URL,
   format, terms and a one-verse sample in `data/raw/SOURCES.md`. If it isn't
   available or the terms don't fit, stop and ask the owner about the fallback.

## Group 2: Raw data

Task 3 is waiting for permission, so tasks 5 and 11 to 17 are blocked. The
owner asked on 2027-01-01 to go on with the rest.

4. [x] Add `data/raw/quran-morphology.txt` (pinned commit) and check its SHA-256.
5. [ ] Add the word-by-word JSON, unmodified, with its SHA-256.
6. [ ] Credit both in `data/raw/SOURCES.md`.

## Group 3: Logic

Pure functions in `scripts/vocabulary.ts`, no file access, like `quran-data.ts`.

7. [x] Parse and validate the morphology (malformed rows fail the build).
8. [x] Ranking rules 1 to 5 and coverage (rule 6).
9. [ ] Alignment check against `splitWords` for both raw files. Any mismatch
   outside the exceptions list fails the build and names the verse.
   Done for the morphology; the word-by-word file is pending.
10. [x] Splits, then anchors and examples.

## Group 4: Glosses

11. [ ] Script that prints each entry's contextual glosses with counts and sample references.
12. [ ] Draft the 57 glosses in `data/curated/vocabulary.json` with status and evidence references.
13. [ ] Generate `data/curated/vocabulary-review.md`: rank, Arabic, count, gloss, status, evidence and three verse references.
14. [ ] Second check of every draft against the Quranic Arabic Corpus dictionary; mark disagreements `needs-review`.

## Group 5: Output

15. [ ] `VocabularyEntry` type in `src/data/types.ts`.
16. [ ] Write `src/data/vocabulary.json` from `npm run data`, one entry per line. Fail if an entry has no gloss, evidence, anchor or example.
17. [ ] Confirm the version in `src/data/meta.json` is unchanged.

## Group 6: Tests

18. [ ] `tests/vocabulary.test.ts` covering everything in `validation.md`.

## Group 7: Docs

19. [ ] README (Data, Project structure), `tech-stack.md` (pipeline, `data/curated/`), CLAUDE.md (curated data, who may set `reviewed`, stable IDs).
20. [ ] `src/data/sources.ts`: add the two sources. Settings shows them from phase 18, when the data is first used.
21. [ ] Roadmap phase 17 checked off; `CHANGELOG.md` `## Unreleased`.
