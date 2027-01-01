# Validation: Vocabulary Data

## Automated Tests

- [ ] `npm run lint`, `npm run typecheck` and `npm test` exit 0 (or `/verify`)

### Specific test coverage required

- [ ] The raw morphology file matches the pinned SHA-256
- [ ] 77,429 words, 6,236 verses, 4,781 units and 76,052 counted segments
- [ ] Words covered by the top 50, 100, 300 and 500 are exactly 37,604, 45,402, 57,707 and 63,175
- [ ] The independent pronoun "he" is rank 20 with 481 occurrences; the attached pronoun in "for him" produces no unit
- [ ] A tie in count gives the same order on every run
- [ ] Word counts match `splitWords` in every verse outside `word-audio-exceptions.json`; a made-up mismatch fails and names the verse
- [ ] The splits give the counts in `requirements.md`, and the output has 57 entries with unique IDs
- [ ] Every anchor and example points to an existing word that contains that entry; none is in the six exception verses; examples have at most 25 words
- [ ] Every sense has evidence, and each evidence reference contains that entry
- [ ] The build fails on a missing gloss and on an unknown status
- [ ] Two runs of `npm run data` write identical files, without network access
- [ ] `verses.json`, `surahs.json` and `meta.json` are unchanged

## Manual Checks

- [ ] The repository is private on GitHub (open it in a private browser window: it must show 404)
- [ ] `git log -p` for the phase contains no API keys
- [ ] Read all 57 rows of `vocabulary-review.md`: meanings are short and agree with the example translations
- [ ] No gloss is `reviewed` unless a person who reads Arabic checked it
- [ ] `npm run build`: the main JS chunk hasn't grown, because nothing imports the vocabulary yet
- [ ] The app opens as before with an existing profile and doesn't re-seed

## Definition of Done

Checks pass, phase 17 is checked off in `roadmap.md`, `CHANGELOG.md` is updated
(changelog skill), and the work is committed and pushed to the working branch.
Unreviewed glosses don't block this phase; they stay marked as drafts.
