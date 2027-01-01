import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  addGlosses,
  buildEntries,
  checkAlignment,
  coveredWords,
  parseMorphology,
  rankUnits,
  wordRef,
  wordUnits,
} from '../scripts/vocabulary.ts'
import verses from '../src/data/verses.json'
import exceptionKeys from '../src/data/word-audio-exceptions.json'
import { splitWords } from '../src/lib/words.ts'

const content = readFileSync(join(import.meta.dirname, '..', 'data', 'raw', 'quran-morphology.txt'), 'utf8')
const words = parseMorphology(content)
const ranked = rankUnits(words)
const exceptions = new Set<string>(exceptionKeys)
const entries = buildEntries(words, verses, exceptions, 50)
const byRef = new Map(words.map((w) => [wordRef(w), w]))

const row = (ref: string, form: string, pos: string, features: string) => [ref, form, pos, features].join('\t')

describe('parseMorphology', () => {
  it('reads the pinned file', () => {
    const hash = createHash('sha256').update(content).digest('hex')
    expect(hash).toBe('742bfac59941b2cb09736d5b7aae694af50792261fb8450cbf6afafcc340645f')
    expect(words).toHaveLength(77_429)
    expect(new Set(words.map((w) => `${w.surah}:${w.ayah}`)).size).toBe(6236)
  })

  it('rejects malformed rows', () => {
    expect(() => parseMorphology('1:1:1:1\tx\tN', 1)).toThrow(/line 1: malformed/)
    expect(() => parseMorphology(row('1:1:1:1', 'x', 'X', 'M'), 1)).toThrow(/part of speech/)
    expect(() => parseMorphology(row('1:1:2:1', 'x', 'N', 'M'), 1)).toThrow(/out of order/)
    expect(() => parseMorphology(row('1:1:1:1', 'x', 'N', 'M'), 2)).toThrow(/expected 2 verses/)
  })
})

describe('ranking', () => {
  it('gives the expected units, segments and coverage', () => {
    expect(ranked).toHaveLength(4781)
    expect(ranked.reduce((sum, u) => sum + u.count, 0)).toBe(76_052)
    expect([50, 100, 300, 500].map((n) => coveredWords(words, ranked, n))).toEqual([37_604, 45_402, 57_707, 63_175])
    expect([ranked[0]!.count, ranked[49]!.count]).toEqual([3226, 247])
  })

  it('counts the independent pronoun "he" but not the attached one in "for him"', () => {
    expect(ranked[19]).toMatchObject({ lemma: 'PRON:3MS', count: 481 })
    const forHim = parseMorphology(
      [
        row('1:1:1:1', '\u0644\u064E', 'P', 'P|PREF|LEM:\u0644'),
        row('1:1:1:2', '\u0647\u064F', 'N', 'PRON|3MS'),
      ].join('\n'),
      1,
    )
    expect(wordUnits(forHim[0]!)).toEqual([])
  })

  it('breaks ties by lemma, whatever the order of the words', () => {
    expect(rankUnits([...words].reverse()).map((u) => u.lemma)).toEqual(ranked.map((u) => u.lemma))
  })
})

describe('checkAlignment', () => {
  it('accepts the real text outside the exceptions', () => {
    expect(() => checkAlignment(words, verses, exceptions)).not.toThrow()
  })

  it('names the verse with a different word count or different letters', () => {
    const edit = (key: string, change: (text: string) => string) =>
      verses.map((v) => (v.key === key ? { ...v, textArabic: change(v.textArabic) } : v))
    const extra = edit('2:255', (text) => `${text} \u0645\u0646`)
    expect(() => checkAlignment(words, extra, exceptions)).toThrow(/2:255: \d+ words/)
    const changed = edit('1:2', (text) => `\u0628${text}`)
    expect(() => checkAlignment(words, changed, exceptions)).toThrow(/1:2: word 1 has different letters/)
  })
})

describe('buildEntries', () => {
  it('splits the relative and the demonstrative into 57 entries with unique IDs', () => {
    expect(entries).toHaveLength(57)
    expect(new Set(entries.map((e) => e.id)).size).toBe(57)
    const countsAtRank = (rank: number) => entries.filter((e) => e.rank === rank).map((e) => e.count)
    expect(countsAtRank(8)).toEqual([304, 68, 1080])
    expect(countsAtRank(11)).toEqual([226, 47, 46, 479, 43, 206])
  })

  it('takes anchors and examples from words with that unit, outside the exceptions', () => {
    for (const entry of entries) {
      expect(entry.examples.length, entry.id).toBeGreaterThan(0)
      expect(entry.examples.length).toBeLessThanOrEqual(5)
      expect(new Set(entry.examples.map((r) => r.replace(/:\d+$/, ''))).size).toBe(entry.examples.length)
      for (const ref of [entry.anchor, ...entry.examples]) {
        const word = byRef.get(ref)!
        expect(wordUnits(word).map((u) => `${u.pos}:${u.lemma}`), ref).toContain(entry.id.split('#')[0])
        expect(exceptions.has(`${word.surah}:${word.ayah}`), ref).toBe(false)
      }
      for (const ref of entry.examples) {
        const verse = verses.find((v) => v.key === ref.replace(/:\d+$/, ''))!
        expect(splitWords(verse.textArabic).length, ref).toBeLessThanOrEqual(25)
      }
    }
  })

  it('is deterministic', () => {
    expect(buildEntries(words, verses, exceptions, 50)).toEqual(entries)
  })
})

describe('addGlosses', () => {
  const two = entries.slice(0, 2)
  const line = (id: string, change: object = {}) => ({ id, gloss: 'TODO', senses: [], status: 'draft', ...change })
  const add = (...lines: object[]) => addGlosses(two, JSON.stringify(lines))

  it('puts the meaning written in the curated file on its entry', () => {
    const [first] = add(line(two[0]!.id, { gloss: 'from', senses: ['of'] }), line(two[1]!.id))
    expect(first!.gloss).toEqual({ primary: 'from', senses: ['of'], status: 'draft' })
  })

  it('rejects a missing, unknown or repeated entry', () => {
    const [a, b] = [two[0]!.id, two[1]!.id]
    expect(() => add(line(a))).toThrow(/no meaning line/)
    expect(() => add(line(a), line(b), line('N:nope'))).toThrow(/no such entry/)
    expect(() => add(line(a), line(a), line(b))).toThrow(/listed twice/)
  })

  it.each([
    [{ gloss: '' }, /1 to 4 words/],
    [{ gloss: 'one two three four five' }, /1 to 4 words/],
    [{ senses: ['a', 'b', 'c'] }, /up to 2/],
    [{ status: 'done' }, /unknown "status"/],
    [{ status: 'reviewed' }, /placeholder/],
  ])('rejects %o', (change, message) => {
    expect(() => add(line(two[0]!.id, change), line(two[1]!.id))).toThrow(message)
  })

  it('accepts the committed file', () => {
    const curated = readFileSync(join(import.meta.dirname, '..', 'data', 'curated', 'vocabulary.json'), 'utf8')
    expect(addGlosses(entries, curated)).toHaveLength(57)
  })
})
