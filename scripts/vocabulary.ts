// Pure logic behind the vocabulary data: parsing the corpus morphology, ranking word units, checking that
// words are numbered like ours and picking what to teach. No file access, so it can be unit tested.
// The rules and their reasons are in specs/2027-01-01-vocabulary-data/requirements.md.

import { GLOSS_PLACEHOLDER, GLOSS_STATUSES, type Gloss, type VocabularyEntry } from '../src/data/types.ts'
import { splitWords } from '../src/lib/words.ts'
import { DataValidationError, EXPECTED_VERSES } from './quran-data.ts'

const SOURCE = 'quran-morphology.txt'
const MAX_EXAMPLES = 5
const MAX_EXAMPLE_WORDS = 25

export type PartOfSpeech = VocabularyEntry['pos']

export interface Segment {
  form: string
  pos: PartOfSpeech
  features: string[]
}

export interface Word {
  surah: number
  ayah: number
  /** 1-based, as in `splitWords` and the word audio. */
  position: number
  segments: Segment[]
}

/** One occurrence of a unit: a lemma (or independent pronoun) with its part of speech. */
export interface Unit {
  lemma: string
  pos: PartOfSpeech
  root?: string
  /** The segment that carries it. */
  segment: Segment
}

export interface RankedUnit {
  rank: number
  lemma: string
  pos: PartOfSpeech
  root?: string
  count: number
}

export type UnitEntry = Omit<VocabularyEntry, 'gloss'>

interface VerseText {
  key: string
  textArabic: string
}

const featureValue = (segment: Segment, name: string) =>
  segment.features.find((f) => f.startsWith(`${name}:`))?.slice(name.length + 1)
const has = (segment: Segment, feature: string) => segment.features.includes(feature)

const verseKey = (w: Word) => `${w.surah}:${w.ayah}`
export const wordRef = (w: Word) => `${w.surah}:${w.ayah}:${w.position}`

/** Parse the tab-separated rows `surah:ayah:word:segment, form, POS, features`. Throws on anything unexpected. */
export function parseMorphology(content: string, expectedVerses = EXPECTED_VERSES): Word[] {
  const problems: string[] = []
  const words: Word[] = []
  const verses = new Set<string>()
  let word: Word | undefined

  content.split(/\r?\n/).forEach((line, i) => {
    if (line.trim() === '') return
    const fail = (why: string) => problems.push(`line ${i + 1}: ${why}`)
    const [ref = '', form = '', pos = '', features = '', ...extra] = line.split('\t')
    const match = /^([1-9]\d*):([1-9]\d*):([1-9]\d*):([1-9]\d*)$/.exec(ref)
    // A suffix can have no form: the elided "me" of "my Lord" has nothing written.
    const written = form !== '' || features.split('|').includes('SUFF')
    if (!match || extra.length > 0 || !written || !features) return fail('malformed (expected 4 tab-separated fields)')
    if (pos !== 'N' && pos !== 'V' && pos !== 'P') return fail(`unknown part of speech "${pos}"`)
    const [surah, ayah, position, segment] = match.slice(1).map(Number) as [number, number, number, number]

    const sameVerse = word?.surah === surah && word.ayah === ayah
    if (!sameVerse || word!.position !== position) {
      if (position !== (sameVerse ? word!.position + 1 : 1)) fail(`word ${ref} out of order`)
      if (!sameVerse && verses.has(`${surah}:${ayah}`)) fail(`verse ${surah}:${ayah} appears twice`)
      verses.add(`${surah}:${ayah}`)
      word = { surah, ayah, position, segments: [] }
      words.push(word)
    }
    if (segment !== word!.segments.length + 1) fail(`segment ${ref} out of order`)
    word!.segments.push({ form, pos, features: features.split('|') })
  })

  if (verses.size !== expectedVerses) problems.push(`expected ${expectedVerses} verses, found ${verses.size}`)
  if (problems.length > 0) throw new DataValidationError(SOURCE, problems)
  return words
}

// After these prefixes (lam, ba, kaf) a pronoun is attached, as in "for him".
const ATTACHING_PREFIXES = new Set(['\u0644', '\u0628', '\u0643'])
// ...except that lam also precedes independent pronouns ("surely he"): huwa, hiya, nahnu and the "ana/anta" family.
const AFTER_LAM_INDEPENDENT = new Set(['\u0647\u0648', '\u0647\u064A', '\u0647\u0649', '\u0646\u062D\u0646'])
const ANA = '\u0623\u064E\u0646'
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g

function isIndependentAfterLam(form: string): boolean {
  const composed = form.normalize('NFC')
  return composed.startsWith(ANA) || AFTER_LAM_INDEPENDENT.has(composed.replace(MARKS, ''))
}

/** The units of one word: prefixes, suffixes and attached pronouns don't count. */
export function wordUnits(word: Word): Unit[] {
  const isStem = (s: Segment) => !has(s, 'PREF') && !has(s, 'SUFF')
  const hasLemmaUnit = word.segments.some((s) => isStem(s) && featureValue(s, 'LEM') !== undefined)
  const units: Unit[] = []
  let prefix: string | undefined

  for (const segment of word.segments) {
    if (has(segment, 'PREF')) prefix = featureValue(segment, 'LEM')
    if (!isStem(segment)) continue
    const lemma = featureValue(segment, 'LEM')
    if (lemma !== undefined) {
      units.push({ lemma, pos: segment.pos, root: featureValue(segment, 'ROOT'), segment })
    } else if (has(segment, 'PRON') && !hasLemmaUnit) {
      const attached =
        prefix !== undefined &&
        ATTACHING_PREFIXES.has(prefix) &&
        !(prefix === '\u0644' && isIndependentAfterLam(segment.form))
      if (attached) continue
      const person = segment.features.find((f) => /^[123][MF]?[SDP]?$/.test(f))
      if (!person) throw new Error(`${wordRef(word)}: pronoun without a person`)
      units.push({ lemma: `PRON:${person}`, pos: segment.pos, segment })
    }
  }
  return units
}

const unitKey = (u: { lemma: string; pos: PartOfSpeech }) => `${u.pos}:${u.lemma}`
// Code point order: `localeCompare` would depend on the machine's locale data.
const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

export function rankUnits(words: Word[]): RankedUnit[] {
  const units = new Map<string, RankedUnit>()
  for (const word of words) {
    for (const { lemma, pos, root } of wordUnits(word)) {
      const known = units.get(unitKey({ lemma, pos }))
      if (known) {
        known.count++
        known.root ??= root
      } else {
        units.set(unitKey({ lemma, pos }), { rank: 0, lemma, pos, root, count: 1 })
      }
    }
  }
  return [...units.values()]
    .sort((a, b) => b.count - a.count || byCodePoint(a.lemma, b.lemma) || byCodePoint(a.pos, b.pos))
    .map((unit, i) => ({ ...unit, rank: i + 1 }))
}

/** Words whose units are all among the first `top`; words without units count as covered. */
export function coveredWords(words: Word[], ranked: RankedUnit[], top: number): number {
  const known = new Set(ranked.slice(0, top).map(unitKey))
  return words.filter((w) => wordUnits(w).every((u) => known.has(unitKey(u)))).length
}

// Plain letters only. The two sources spell vowel marks, hamzas and small signs differently, and one writes an
// extra alif maqsura under a dagger alif.
const skeleton = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\u0649\u0670/g, '')
    .replace(/[^\u0627-\u063A\u0641-\u064A\u0671]/g, '')

/** Throws unless every verse outside `exceptions` has the same words, in the same order, as the morphology. */
export function checkAlignment(words: Word[], verses: VerseText[], exceptions: ReadonlySet<string>): void {
  const byVerse = new Map<string, Word[]>()
  for (const w of words) {
    const list = byVerse.get(verseKey(w))
    if (list) list.push(w)
    else byVerse.set(verseKey(w), [w])
  }
  const problems: string[] = []
  for (const verse of verses) {
    const theirs = byVerse.get(verse.key) ?? []
    byVerse.delete(verse.key)
    if (exceptions.has(verse.key)) continue
    const ours = splitWords(verse.textArabic)
    if (ours.length !== theirs.length) {
      problems.push(`${verse.key}: ${ours.length} words in the text, ${theirs.length} in the morphology`)
      continue
    }
    const differs = ours.findIndex(
      (word, i) => skeleton(word) !== skeleton(theirs[i]!.segments.map((s) => s.form).join('')),
    )
    if (differs >= 0) problems.push(`${verse.key}: word ${differs + 1} has different letters`)
  }
  for (const key of byVerse.keys()) problems.push(`${key}: not in the text`)
  if (problems.length > 0) throw new DataValidationError('morphology vs Arabic text', problems)
}

/** Which entry an occurrence of a split unit belongs to; `undefined` when that form isn't taught. */
type Split = { suffixes: string[]; suffixOf: (word: Word, unit: Unit) => string | undefined }

const genderNumber = (segment: Segment) => segment.features.find((f) => /^(MS|FS|MD|FD|MP|FP|P)$/.test(f))

// Units that merge words a beginner has to learn one by one.
const SPLITS: Record<string, Split> = {
  // The relative pronoun.
  'N:\u0627\u0644\u0651\u064E\u0630\u0650\u064A': {
    suffixes: ['ms', 'fs', 'mp'],
    suffixOf: (_, unit) => ({ MS: 'ms', FS: 'fs', MP: 'mp' })[genderNumber(unit.segment) ?? ''],
  },
  // The demonstrative: "this" carries the attention prefix, "that" a distance or address suffix.
  'N:\u0630\u0627': {
    suffixes: ['this-ms', 'this-fs', 'this-p', 'that-ms', 'that-fs', 'that-p'],
    suffixOf: (word, unit) => {
      const distance = word.segments.some((s) => has(s, 'ATT'))
        ? 'this'
        : word.segments.some((s) => has(s, 'DIST') || has(s, 'ADDR'))
          ? 'that'
          : undefined
      const number = ({ MS: 'ms', FS: 'fs', P: 'p' } as Record<string, string>)[genderNumber(unit.segment) ?? '']
      return distance && number ? `${distance}-${number}` : undefined
    },
  },
}

interface Occurrence {
  word: Word
  /** The written word in our Arabic text. */
  text: string
}

const byVerseOrder = (a: Word, b: Word) => a.surah - b.surah || a.ayah - b.ayah || a.position - b.position

/**
 * The entries for the `top` units: one each, or several for a split unit. Anchors and examples never come from
 * `exceptions`, because those verses have no word audio.
 */
export function buildEntries(
  words: Word[],
  verses: VerseText[],
  exceptions: ReadonlySet<string>,
  top: number,
): UnitEntry[] {
  const ranked = rankUnits(words).slice(0, top)
  const topUnits = new Set(ranked.map(unitKey))
  const texts = new Map(verses.map((v) => [v.key, splitWords(v.textArabic)]))
  const counts = new Map<string, number>()
  const occurrences = new Map<string, Occurrence[]>()
  /** Per verse, how many unit occurrences are outside the top: fewer makes an easier example. */
  const unknown = new Map<string, number>()

  for (const word of words) {
    const key = verseKey(word)
    for (const unit of wordUnits(word)) {
      const parent = unitKey(unit)
      if (!topUnits.has(parent)) {
        unknown.set(key, (unknown.get(key) ?? 0) + 1)
        continue
      }
      const split = SPLITS[parent]
      const suffix = split?.suffixOf(word, unit)
      if (split && !suffix) continue
      const id = suffix ? `${parent}#${suffix}` : parent
      counts.set(id, (counts.get(id) ?? 0) + 1)
      if (exceptions.has(key)) continue
      const text = texts.get(key)?.[word.position - 1]
      if (text === undefined) throw new Error(`${wordRef(word)} is not in the Arabic text`)
      const list = occurrences.get(id)
      if (list) list.push({ word, text })
      else occurrences.set(id, [{ word, text }])
    }
  }

  const length = (o: Occurrence) => texts.get(verseKey(o.word))!.length

  function pickAnchor(found: Occurrence[]): string {
    const forms = new Map<string, number>()
    for (const o of found) forms.set(o.text, (forms.get(o.text) ?? 0) + 1)
    const most = Math.max(...forms.values())
    const [best] = found
      .filter((o) => forms.get(o.text) === most)
      .sort((a, b) => length(a) - length(b) || byVerseOrder(a.word, b.word))
    return wordRef(best!.word)
  }

  function pickExamples(found: Occurrence[]): string[] {
    const difficulty = (o: Occurrence) => unknown.get(verseKey(o.word)) ?? 0
    const pool = found
      .filter((o) => length(o) <= MAX_EXAMPLE_WORDS)
      .sort((a, b) => difficulty(a) - difficulty(b) || length(a) - length(b) || byVerseOrder(a.word, b.word))
    const picked: Occurrence[] = []
    const usedVerses = new Set<string>()
    const usedForms = new Set<string>()
    while (picked.length < MAX_EXAMPLES) {
      const free = pool.filter((o) => !usedVerses.has(verseKey(o.word)))
      const next = free.find((o) => !usedForms.has(o.text)) ?? free[0]
      if (!next) break
      picked.push(next)
      usedVerses.add(verseKey(next.word))
      usedForms.add(next.text)
    }
    return picked.map((o) => wordRef(o.word))
  }

  return ranked.flatMap((unit) => {
    const parent = unitKey(unit)
    const ids = SPLITS[parent]?.suffixes.map((s) => `${parent}#${s}`) ?? [parent]
    return ids.map((id) => {
      const found = occurrences.get(id)
      if (!found) throw new Error(`${id} has no usable occurrence`)
      const { rank, lemma, pos, root } = unit
      return {
        id,
        rank,
        count: counts.get(id)!,
        lemma,
        pos,
        ...(root && { root }),
        anchor: pickAnchor(found),
        examples: pickExamples(found),
      }
    })
  })
}

const GLOSSES = 'data/curated/vocabulary.json'
const MAX_GLOSS_WORDS = 4
const MAX_SENSES = 2

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

/** Join each entry with its hand-written meaning. Every entry needs exactly one line, and no line can be left over. */
export function addGlosses(entries: UnitEntry[], content: string): VocabularyEntry[] {
  const rows: unknown = JSON.parse(content)
  if (!Array.isArray(rows)) throw new DataValidationError(GLOSSES, ['expected a JSON array'])

  const problems: string[] = []
  const glosses = new Map<string, Gloss>()
  rows.forEach((row: Record<string, unknown>, i) => {
    const { id, gloss, senses, status } = row ?? {}
    if (!isText(id)) return problems.push(`item ${i + 1}: missing "id"`)
    const fail = (why: string) => problems.push(`${id}: ${why}`)
    if (glosses.has(id)) fail('listed twice')
    if (!isText(gloss) || gloss.trim().split(/\s+/).length > MAX_GLOSS_WORDS) {
      fail(`"gloss" must have 1 to ${MAX_GLOSS_WORDS} words`)
    }
    if (!Array.isArray(senses) || senses.length > MAX_SENSES || !senses.every(isText)) {
      fail(`"senses" must be a list of up to ${MAX_SENSES} texts`)
    }
    if (!GLOSS_STATUSES.includes(status as Gloss['status'])) fail(`unknown "status" ${JSON.stringify(status)}`)
    if (status === 'reviewed' && gloss === GLOSS_PLACEHOLDER) fail('a placeholder can\'t be "reviewed"')
    glosses.set(id, { primary: gloss, senses, status } as Gloss)
  })

  const ids = new Set(entries.map((e) => e.id))
  for (const id of glosses.keys()) if (!ids.has(id)) problems.push(`${id}: no such entry`)
  for (const id of ids) if (!glosses.has(id)) problems.push(`${id}: no meaning line`)
  if (problems.length > 0) throw new DataValidationError(GLOSSES, problems)

  return entries.map(({ anchor, examples, ...unit }) => ({ ...unit, gloss: glosses.get(unit.id)!, anchor, examples }))
}

/** A Markdown table to read while writing the meanings. Generated: edits belong in the curated JSON. */
export function reviewSheet(vocabulary: VocabularyEntry[], verses: VerseText[]): string {
  const texts = new Map(verses.map((v) => [v.key, splitWords(v.textArabic)]))
  const word = (ref: string) => {
    const [surah, ayah, position] = ref.split(':')
    return texts.get(`${surah}:${ayah}`)![Number(position) - 1]!
  }
  const cell = (text: string) => text.replaceAll('|', '\\|')
  const rows = vocabulary.map((e) => {
    const meaning = [e.gloss.primary, ...e.gloss.senses].join('; ')
    const examples = e.examples.slice(0, 3).map((ref) => ref.replace(/:\d+$/, ''))
    return `| ${e.rank} | \`${e.id}\` | ${word(e.anchor)} | ${e.count} | ${cell(meaning)} | ${e.gloss.status} | ${examples.join(', ')} |`
  })
  return [
    '# Vocabulary review',
    '',
    'Generated by `npm run data`. Don\'t edit: change `data/curated/vocabulary.json`.',
    '',
    '| Rank | ID | Word taught | Count | Meaning | Status | Examples |',
    '| ---: | --- | --- | ---: | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n')
}
