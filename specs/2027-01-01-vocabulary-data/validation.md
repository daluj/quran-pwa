# Validation: Vocabulary Data

## Automated Tests

- [x] `npm run lint`, `npm run typecheck` and `npm test` exit 0 (or `/verify`)

### Specific test coverage required

- [x] The raw morphology file matches the pinned SHA-256
- [x] 77,429 words, 6,236 verses, 4,781 units and 76,052 counted segments
- [x] Words covered by the top 50, 100, 300 and 500 are exactly 37,604, 45,402, 57,707 and 63,175
- [x] The independent pronoun "he" is rank 20 with 481 occurrences; the attached pronoun in "for him" produces no unit
- [x] A tie in count gives the same order on every run
- [x] Word counts match `splitWords` in every verse outside `word-audio-exceptions.json`; a made-up mismatch fails and names the verse
- [x] The splits give the counts in `requirements.md`, and the output has 57 entries with unique IDs
- [x] Every anchor and example points to an existing word that contains that entry; none is in the six exception verses; examples have at most 25 words
- [x] The build fails on a missing or unknown entry, a meaning over 4 words, an unknown status, and a
  `reviewed` placeholder
- [x] A meaning edited in `data/curated/vocabulary.json` reaches `vocabulary.json` with `npm run data`
- [x] Two runs of `npm run data` write identical files, without network access
- [x] This feature leaves `verses.json`, `surahs.json` and `meta.json` unchanged (they were regenerated in a
  separate fix for an earlier translation edit)

## Manual Checks

- [x] `data/raw/SOURCES.md` reproduces the corpus notice and says the fork is modified
- [x] `git log -p` for the phase contains no API keys
- [x] No gloss is `reviewed` unless a person who reads Arabic checked it
- [x] `npm run build`: the main JS chunk hasn't grown, because nothing imports the vocabulary yet
- [ ] The app opens as before with an existing profile and doesn't re-seed

## Definition of Done

Checks pass, phase 17 is checked off in `roadmap.md`, `CHANGELOG.md` is updated
(changelog skill), and the work is committed and pushed to the working branch.
Unreviewed glosses don't block this phase; they stay marked as drafts.
