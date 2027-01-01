# Validation: Learn — First Study Session

## Automated Tests

- [x] `npm run lint`, `npm run typecheck` and `npm test` exit 0 (CI, Node 24)

### Specific test coverage required

- [x] "Got it" schedules later than "Forgot"; a forgotten card returns the same session
- [x] At most 5 new entries per local day; due cards come first
- [x] A rating writes card and log together; if the log fails, neither is saved
- [x] Undo restores the previous card (or removes a new one) and its log row
- [x] Recognise is skipped with fewer than 4 different meanings, and offers exactly one right answer
- [x] Version 4 data survives the upgrade to version 5
- [x] A backup round-trips progress; one without `learn` keeps it; an invalid `learn` changes nothing
- [x] App test: study a new word from the Learn tab; the counts update
- [x] axe passes on the overview and each session step

## Manual Checks (real browser)

`npm run build && npm run preview`

- [x] 320px and desktop widths, light and dark: five tabs fit, no horizontal scroll
- [x] axe with color contrast on each step
- [x] Open Learn online, go offline, reload: a session works, with audio
- [x] The main JS chunk holds no vocabulary; Learn loads as its own chunk
- [ ] An existing profile keeps lists, bookmarks, settings and ticks after the upgrade
- [ ] Owner: `NODE_VERSION=24` in Cloudflare Pages and the preview build succeeds

## Definition of Done

Checks pass, phase 18 is checked off in `roadmap.md`, `CHANGELOG.md` is updated,
and the owner has reviewed the pull request.
