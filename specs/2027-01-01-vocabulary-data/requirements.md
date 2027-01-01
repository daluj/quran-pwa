# Requirements: Vocabulary Data

## Scope

Build the data behind the future **Learn** tab: a frequency ranking of every
word unit in the Quran, and complete entries (meaning with evidence, taught
form, example verses) for the 50 most frequent units. Data only: nothing in
the app changes for the user. Phases 18 to 22 build on it.

### Included

- Morphology and English word-by-word files in `data/raw/`, pinned and credited.
- A pure, tested ranking of all units (rules below).
- A check that the morphology, the word-by-word file and our Tanzil text number words the same way.
- Generated `src/data/vocabulary.json`, committed, built by `npm run data`.
- Hand-maintained `data/curated/vocabulary.json`: splits and glosses with their status and evidence.
- A readable review sheet, `data/curated/vocabulary-review.md`, generated from the same data.

Fields of one generated entry:

| Field | Meaning |
| --- | --- |
| `id` | Stable ID (`<pos>:<lemma>`, plus `#<suffix>` for splits). Never derived from rank, never reused |
| `rank`, `count` | Position of the parent unit; occurrences of this entry |
| `lemma`, `pos`, `root` | From the morphology; `root` is optional |
| `gloss` | `primary` (1 to 4 words), up to two `senses`, `status`: `draft`, `needs-review` or `reviewed` |
| `anchor` | Word reference `surah:ayah:word` of the form taught first |
| `examples` | Up to 5 word references, one per verse |

References only: the app reads the Arabic from `verses.json`, so the text has one source.

### Not included

- Any UI, route, tab, setting, Dexie table or backup change.
- Scheduling and `ts-fsrs` (phase 18), script lessons (phase 19), glosses for units 51 to 300 and the prefix and pronoun cards (phase 20).
- Spanish glosses, transliteration, downloaded audio.

## Ranking rules

The morphology has tab-separated rows: `surah:ayah:word:segment`, form, part
of speech (`N`, `V`, `P`), features separated by `|`.

1. Group segments by word. Ignore segments with `PREF` or `SUFF`.
2. A remaining segment with `LEM:` gives the unit (lemma, part of speech).
3. A remaining segment with `PRON` and no lemma is **attached**, and ignored,
   when the word already has a unit, or when the last prefix before it has the
   lemma lam, ba or kaf. Exception: after lam, the forms for "he", "she", "we"
   and those starting with alif-hamza + fatha + nun are independent. Any other
   is an **independent pronoun**, giving the unit (`PRON:` + person, part of speech).
4. Ignore other segments with no lemma.
5. Count every segment. Sort by count (descending), then lemma, then part of
   speech, both by code point.
6. A word is covered when all its units are known. Words with no units count as covered.

Without rule 3, independent pronouns disappear silently, including "he" (rank 20, 481 times).

### Expected results

Computed on 2027-01-01 from the pinned file and this repo's `verses.json`.

| Check | Value |
| --- | ---: |
| Words / verses in the morphology | 77,429 / 6,236 |
| Units / counted segments | 4,781 / 76,052 |
| Words covered by the top 50 | 37,604 (48.6%) |
| Words covered by the top 100 | 45,402 (58.6%) |
| Words covered by the top 300 | 57,707 (74.5%) |
| Words covered by the top 500 | 63,175 (81.6%) |
| Count of the unit at rank 1 / 50 | 3,226 / 247 |

### Splits

Two units in the top 50 merge words a beginner must learn separately. Ranking
happens before splitting; each new entry keeps its parent's rank and has its own count.

| Parent (rank, count) | Entries (count) | Not taught |
| --- | --- | --- |
| Relative (8, 1,468) | masculine 304, feminine 68, masculine plural 1,080 | 16 dual and feminine plural |
| Demonstrative (11, 1,058) | this: masculine 226, feminine 47, plural 46; that: masculine 479, feminine 43, plural 206 | 11 bare and dual |

"This" has the attention prefix (`ATT`); "that" has no `ATT` but a distance or
address suffix (`DIST`, `ADDR`). Forms with neither are bare.

The top 50 units therefore give **57 entries**.

## Decisions

- **50 units first** (owner, 2027-01-01). Enough to test a real study session in
  phase 18 before spending review effort on 300.
- **Glosses are drafted from published word-by-word data, with evidence**
  (owner). That data is contextual ("in the earth"), so it can't be used as a
  meaning directly. For each entry, collect its contextual glosses with counts
  and write a short gloss; every sense needs at least one supporting reference.
  Never write a gloss from memory alone.
- **Only a person sets `reviewed`.** Function words, words with theological
  weight and conflicting evidence are `needs-review`. The owner doesn't read
  Arabic yet, so an outside reader is needed. Later phases label unreviewed
  meanings "Draft meaning".
- **Learn is for personal use, always** (owner). The corpus is GPL, its terms
  say the file may not be changed, and the terms of the audio are not confirmed.
- **The repository stays public** (owner, 2027-01-01, replacing the earlier
  decision to make it private first). Pushing the morphology there redistributes
  it, whatever the intended use. Its copyright notice is reproduced in
  `data/raw/SOURCES.md`, which also says the fork is a modified version.
- **Nothing that needs permission is committed.** The word-by-word translation
  stays out until its rights holder agrees.
- **The corrected fork of the corpus**, not the original v0.4: it fixes lemmas
  and uses Arabic instead of Buckwalter. Its lemma changes affect the ranking, so the commit is pinned.
- **Part of `npm run data`**, so CI's stale-data check also covers it. The build
  never uses the network. `meta.json`'s version hash must not change, or every
  install would re-seed its verses for nothing.
- **The six verses in `word-audio-exceptions.json` are never used** as anchors or
  examples. They still count in the ranking.
- **Anchor:** the most common written form that has word audio, in the shortest
  verse, ties broken by reference. Word audio pronounces the form in the verse,
  not the dictionary form, so text and audio must share one reference.
- **Examples:** whole verses of at most 25 words, preferring different written
  forms, then the fewest unit occurrences ranked below 50, then the shortest verse,
  then the reference. Every top-50 unit has at least 142 eligible verses.
- **No new dependencies.** Use the JSON export, not SQLite.

## Context

- [mission.md](../mission.md) describes a free public app. "Personal always"
  contradicts its Primary Audience section, which must change (plan, task 2).
  "No gamification" still holds and shapes the whole Learn feature.
- [tech-stack.md](../tech-stack.md); data pipeline in `scripts/build-quran-data.ts` and `scripts/quran-data.ts`.
- `src/lib/words.ts` (`splitWords`) already defines word numbering. Compared with
  the morphology: 6,232 of 6,236 verses have the same word count and identical
  consonants (comparing plain letters only: no vowel marks, hamzas or small
  signs, and without the ى that only carries a dagger alif). The other four (2:181, 8:6, 13:37, 37:130) are already in the exceptions list.

### Sources

| Data | Source | Status |
| --- | --- | --- |
| Morphology | `github.com/mustafa0x/quran-morphology`, commit `8f38b39016824284f9ed16ae15069ff9102c4acf`, `quran-morphology.txt`, SHA-256 `742bfac59941b2cb09736d5b7aae694af50792261fb8450cbf6afafcc340645f` | GPL (Quranic Arabic Corpus v0.4, Kais Dukes). Credit it and link `corpus.quran.com`. The original terms say the file may not be changed; the fork did change it |
| English word by word | QUL, `qul.tarteel.ai/resources/translation` | "English Word by Word Translation": **permission required** (all rights reserved), checked 2027-01-01, see `data/raw/SOURCES.md`. Waiting for the owner's decision |
| Fallback | Quran Foundation Content API, downloaded once by hand | Needs a client ID and secret. Don't use `api.quran.com/api/v4`: deprecated on 2026-12-01 |

### Decisions for the whole Learn feature

- Goal: recognise frequent words when reading. Arabic to English only.
- The learner can't read the script yet, so words unlock as their letters are taught, with no transliteration by default.
- Coverage is not comprehension: the top 300 units cover 74.5% of words but
  complete only 472 verses (7.6%). Never write "you understand 75% of the Quran".
- Keep it isolated in `src/features/learn/` and lazy-loaded, so reading stays fast and simple.
