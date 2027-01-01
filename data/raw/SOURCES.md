# Data sources

Files in this folder are imported as-is and never edited by hand.
`scripts/build-quran-data.ts` reads them and generates `src/data/*.json`.

## Arabic text — `quran-uthmani.txt`

- **Name:** Tanzil Quran Text (Uthmani, Version 1.1)
- **Source:** Tanzil Project — https://tanzil.net
- **Format:** "Text (with aya numbers)" — `surah|ayah|text`, one verse per line
- **License:** Creative Commons Attribution 3.0. Verbatim copies may be
  distributed; the source (Tanzil Project) must be clearly indicated with a link
  to tanzil.net. The full copyright block is kept at the end of the file.
- **Processing note:** in this text the Bismillah is prefixed to verse 1 of
  every surah except surah 1 (where it *is* verse 1) and surah 9 (which has
  none). The build script removes that prefix from verse 1 of surahs 2–114
  (except 9) so the Bismillah is shown once, in the surah header, matching the
  translation's verse boundaries. The raw file is not modified.

## Arabic font — `src/assets/fonts/UthmanicHafs1Ver18.woff2`

- **Name:** KFGQPC Uthmanic Hafs (version 18), the font Quran.com uses for the
  Uthmani script
- **Source:** King Fahd Glorious Quran Printing Complex (https://qurancomplex.gov.sa),
  copied from https://quran.com/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2
  on 2026-10-22
- **License:** **to confirm.** KFGQPC publishes it for free use in Quran
  applications; check the terms on qurancomplex.gov.sa before a public release.
  The file is used unmodified.
- **Why:** Amiri Quran misplaced dagger alifs, hamzas and small marks in some
  verses (e.g. 2:104). Amiri Quran stays as the fallback.
- **Processing note:** the font draws Tanzil's U+06DF (small high rounded zero)
  as a dotted circle and has the mark at U+06E0, so the app swaps the two when
  *showing* text (`forDisplay` in `src/lib/arabic.ts`). The data and search are
  unchanged.

## Spanish translation — `es.translation.txt`

- **Name:** Spanish (Spain) translation, made for this project
- **Translator:** Claude (Anthropic), translating directly from
  `quran-uthmani.txt` with the owner's guidelines; not derived from the
  English file
- **Status:** machine translation; to be reviewed by a qualified reader of
  Arabic before it's presented as authoritative. Guidelines, terminology
  decisions and contested verses are in
  [`specs/2026-10-21-spanish-translation/`](../../specs/2026-10-21-spanish-translation/)
- **Format:** same as the English file — `surah|ayah|text`, one verse per
  line, 6236 lines; 1:1 is the Bismillah, and verse 1 of the other surahs
  doesn't repeat it

## English translation — `en.translation.txt`

> **TODO — placeholder data.** Replace with the real details before relying on
> this translation being redistributable.

- **Name:** Example English Translation (placeholder)
- **Translator:** Unknown Translator (placeholder)
- **Source:** https://example.com (placeholder)
- **License:** Unknown (placeholder)
- **Format:** "Text (with aya numbers)" — `surah|ayah|text`, one verse per line

## Word audio — `https://audio.qurancdn.com/wbw/`

Not a file in this folder: the app plays it from the network.

- **Name:** Quran.com word-by-word audio
- **Source:** Quran.com's CDN, one MP3 per word:
  `https://audio.qurancdn.com/wbw/SSS_AAA_WWW.mp3` (surah, ayah and word
  position, zero-padded to three digits; `002_101_001.mp3` is the first word
  of 2:101). Checked on 2026-10-22.
- **License:** **to confirm.** The CDN states none. Check Quran.com's terms
  (https://quran.com) and, if needed, ask them before a public release.
- **Numbering:** word *n* is the *n*th space-separated word of the Tanzil
  text. Six verses disagree with the audio's count (2:181, 8:6, 12:8, 13:37,
  37:130, 79:1); they are listed in `src/data/word-audio-exceptions.json` and
  have no word audio. Regenerate with `npm run verify:word-audio`.
- **Offline:** words the user plays are cached in the browser (`word-audio`
  cache, up to 1500 files for 30 days); nothing is bundled.

## English word by word — not imported (permission required)

Checked on 2027-01-01 for the Learn feature. **No file from this source is in the repository.**

- **Name:** English Word by Word Translation (QUL)
- **Translator:** Dr. Shehnaz Shaikh (first published 2009-2017, according to QUL)
- **URL:** https://qul.tarteel.ai/resources/translation/english-word-by-word-translation
- **Origin given by QUL:** https://www.islamicstudies.info/quran/wordtranslation.php?ch=1
- **Format:** JSON (541 KB) or SQLite; SQLite columns `surah_number`, `ayah_number`,
  `word_number`, `text`. The download needs a free account.
- **License:** "Permission required", all rights reserved. QUL says to ask the rights holder
  before any use beyond reading it on QUL, including changing or sharing it, and to credit the
  author and the rights holder. QUL marks this licence information as "unverified".
- **Sample:** none; the file hasn't been downloaded.

## Quran morphology — `quran-morphology.txt`

- **Name:** Quranic Arabic Corpus morphology, corrected fork
- **Source:** https://github.com/mustafa0x/quran-morphology, commit
  `8f38b39016824284f9ed16ae15069ff9102c4acf`, file `quran-morphology.txt`
- **SHA-256:** `742bfac59941b2cb09736d5b7aae694af50792261fb8450cbf6afafcc340645f`
- **Original:** Quranic Arabic Corpus v0.4, Kais Dukes — http://corpus.quran.com
- **Modified version:** the fork changes the original (Arabic instead of Buckwalter,
  lemma and root fixes, among others) and its file carries no copyright notice. The
  original's terms say changing it is not allowed. Used here unmodified from the fork.
- **License:** GNU General Public License. The terms of use shown at
  http://corpus.quran.com/download/ (read on 2027-01-01) include this notice:

```
Quranic Arabic Corpus (Version 0.4)
Copyright (C) 2011 Kais Dukes
License: GNU General Public License

The Quranic Arabic Corpus includes syntactic and morphological
annotation of the Quran, and builds on the verified Arabic text
distributed by the Tanzil project.

TERMS OF USE:

- Permission is granted to copy and distribute verbatim copies
  of this file, but CHANGING IT IS NOT ALLOWED.

- This annotation can be used in any website or application,
  provided its source (the Quranic Arabic Corpus) is clearly
  indicated, and a link is made to http://corpus.quran.com to enable
  users to keep track of changes.

- This copyright notice shall be included in all verbatim copies
  of the text, and shall be reproduced appropriately in all works
  derived from or containing substantial portion of this file.

Please check updates at: http://corpus.quran.com/download
```
