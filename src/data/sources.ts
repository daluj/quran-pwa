// Shown on the Settings page. Keep in sync with data/raw/SOURCES.md.
export const SOURCES = {
  arabic: {
    name: 'Tanzil Quran Text (Uthmani, version 1.1)',
    url: 'https://tanzil.net',
    license: 'Creative Commons Attribution 3.0',
  },
  morphology: {
    name: 'Quranic Arabic Corpus morphology (corrected fork)',
    url: 'http://corpus.quran.com',
    license: 'GNU General Public License',
  },
  wordAudio: {
    name: 'Quran.com word-by-word audio',
    url: 'https://quran.com',
    // TODO: no license is stated for the audio files; confirm before a public release.
    license: 'To be confirmed',
    note: 'Played from audio.qurancdn.com; words you have played are kept for offline use.',
  },
  translations: {
    // The file's origin isn't recorded (data/raw/SOURCES.md): say so rather than guess.
    en: {
      name: 'English translation',
      translator: 'Unknown translator',
      license: 'Unknown license',
      note: 'The source of this translation is not recorded.' as string | undefined,
    },
    es: {
      name: 'Spanish (Spain) translation',
      translator: 'Claude (Anthropic), from the Arabic',
      license: 'Made for this project',
      note: 'Machine translation, not yet reviewed by a qualified reader of Arabic.',
    },
  },
}
