# Validation: Learn — First Study Session

## Automated Tests

- [ ] `npm run lint`, `npm run typecheck` and `npm test` exit 0 (CI, Node 24)

### Specific test coverage required

- [ ] "Got it" schedules later than "Forgot"; a forgotten card returns the same session
- [ ] At most 5 new entries per local day; due cards come first
- [ ] A rating writes card and log together; if the log fails, neither is saved
- [ ] Undo restores the previous card (or removes a new one) and its log row
- [ ] Recognise is skipped with fewer than 4 different meanings, and offers exactly one right answer
- [ ] Version 4 data survives the upgrade to version 5
- [ ] A backup round-trips progress; one without `learn` keeps it; an invalid `learn` changes nothing
- [ ] App test: study a new word from the Learn tab; the counts update
- [ ] axe passes on the overview and each session step

## Manual Checks (real browser)

`npm run build && npm run preview`

- [ ] 320px and desktop widths, light and dark: five tabs fit, no horizontal scroll
- [ ] axe with color contrast on each step
- [ ] Open Learn online, go offline, reload: a session works, with audio
- [ ] The main JS chunk holds no vocabulary; Learn loads as its own chunk
- [ ] An existing profile keeps lists, bookmarks, settings and ticks after the upgrade
- [ ] Owner: `NODE_VERSION=24` in Cloudflare Pages and the preview build succeeds

## Definition of Done

Checks pass, phase 18 is checked off in `roadmap.md`, `CHANGELOG.md` is updated,
and the owner has reviewed the pull request.
