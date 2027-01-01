import { Download, Upload } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { buttonStyles } from '../../components/buttonStyles'
import { Dialog } from '../../components/Dialog'
import { Header } from '../../components/layout/Header'
import meta from '../../data/meta.json'
import { SOURCES } from '../../data/sources'
import { TRANSLATION_LANGUAGES, type TranslationLanguage } from '../../data/types'
import {
  BackupError,
  backupFileName,
  createBackup,
  parseBackupFile,
  restoreBackup,
  summarizeBackup,
  type Backup,
} from '../../db/backup'
import { ARABIC_FONT_SIZE, type ThemePreference } from '../../db/db'
import { setSetting, useSettings } from '../../db/settings'
import { forDisplay } from '../../lib/arabic'
import { usePersistedStorage } from '../../lib/usePersistedStorage'
import { useTheme } from '../../theme/ThemeProvider'
import { WordAudioOffline } from './WordAudioOffline'

export function SettingsPage() {
  return (
    <>
      <Header title="Settings" />
      <div className="divide-y divide-border">
        <AppearanceSection />
        <ReadingSection />
        <Section title="Word audio offline">
          <WordAudioOffline />
        </Section>
        <DataSection />
        <AboutSection />
      </div>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="px-4 py-5">
      <h2 id={id} className="mb-3 text-xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Switch({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  const labelId = useId()
  const hintId = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="min-w-0">
        <span id={labelId} className="block text-[15px]">
          {label}
        </span>
        {hint && (
          <span id={hintId} className="block text-sm text-muted">
            {hint}
          </span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={hint ? hintId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? 'bg-accent' : 'bg-border'
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </div>
  )
}

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

function AppearanceSection() {
  const { preference, setPreference } = useTheme()
  return (
    <Section title="Appearance">
      <fieldset>
        <legend className="mb-2 text-[15px] text-muted">Theme</legend>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ value, label }) => (
            <label
              key={value}
              className={`cursor-pointer rounded-xl border-2 px-3 py-3 text-center font-bold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                preference === value ? 'border-accent text-accent' : 'border-border hover:bg-hover'
              }`}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={preference === value}
                onChange={() => setPreference(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </Section>
  )
}

function ReadingSection() {
  const { showTranslation, englishOnly, readingMode, arabicFontSize, translationLanguage } = useSettings()
  const sizeId = useId()
  const languageId = useId()

  return (
    <Section title="Reading">
      <div className="flex items-center justify-between gap-4 py-2">
        <label htmlFor={languageId} className="text-[15px]">
          Translation language
        </label>
        <select
          id={languageId}
          value={translationLanguage}
          onChange={(e) => void setSetting('translationLanguage', e.target.value as TranslationLanguage)}
          className="rounded-md border border-border bg-bg px-2 py-1 text-[15px]"
        >
          {Object.entries(TRANSLATION_LANGUAGES).map(([code, name]) => (
            <option key={code} value={code} lang={code}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <Switch
        label="Show translation"
        checked={showTranslation || englishOnly}
        disabled={englishOnly}
        hint={englishOnly ? 'Always shown while only the translation is shown.' : undefined}
        onChange={(on) => void setSetting('showTranslation', on)}
      />
      <Switch
        label="Only show translation"
        hint="Hides the Arabic text."
        checked={englishOnly}
        onChange={(on) => void setSetting('englishOnly', on)}
      />
      <Switch
        label="Reading mode"
        hint="The Quran shows only each verse's number and text."
        checked={readingMode}
        onChange={(on) => void setSetting('readingMode', on)}
      />

      <div className="py-2">
        <div className="flex items-center justify-between">
          <label htmlFor={sizeId} className="text-[15px]">
            Arabic text size
          </label>
          <span className="text-sm text-muted tabular-nums">{arabicFontSize}px</span>
        </div>
        <input
          id={sizeId}
          type="range"
          min={ARABIC_FONT_SIZE.min}
          max={ARABIC_FONT_SIZE.max}
          step={ARABIC_FONT_SIZE.step}
          value={arabicFontSize}
          onChange={(e) => void setSetting('arabicFontSize', Number(e.target.value))}
          aria-valuetext={`${arabicFontSize} pixels`}
          className="mt-2 w-full accent-[var(--accent)]"
        />
        <p
          lang="ar"
          aria-label="Preview"
          className="quran-text mt-3 rounded-xl bg-surface px-4 py-2 text-center!"
          style={{ ['--arabic-font-size' as string]: `${arabicFontSize}px` }}
        >
          {forDisplay(meta.bismillah)}
        </p>
      </div>
    </Section>
  )
}

function DataSection() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup>()
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string }>()
  const persisted = usePersistedStorage()

  async function onExport() {
    const backup = await createBackup()
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = backupFileName()
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    const s = summarizeBackup(backup)
    setMessage({ kind: 'ok', text: `Exported ${s.prayer + s.collection} lists and ${s.verses} saved verses.` })
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    setMessage(undefined)
    try {
      setPending(await parseBackupFile(await file.text()))
    } catch (err) {
      setMessage({
        kind: 'error',
        text: err instanceof BackupError ? err.message : `Couldn't read the file: ${String(err)}`,
      })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function onRestore() {
    if (!pending) return
    try {
      await restoreBackup(pending)
      setMessage({ kind: 'ok', text: 'Backup restored.' })
    } catch (err) {
      setMessage({ kind: 'error', text: `Restore failed, nothing was changed: ${String(err)}` })
    } finally {
      setPending(undefined)
    }
  }

  const summary = pending && summarizeBackup(pending)

  return (
    <Section title="Your data">
      <p className="text-[15px] text-muted">
        Prayer topics, collections, bookmarks, settings and Learn progress are stored only on this device. Export a backup to keep
        them safe or move them to another device.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => void onExport()} className={`${buttonStyles.secondary} flex items-center gap-2`}>
          <Download className="size-4" aria-hidden="true" />
          Export backup
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={`${buttonStyles.secondary} flex items-center gap-2`}
        >
          <Upload className="size-4" aria-hidden="true" />
          Import backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          aria-label="Backup file"
          className="hidden"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>
      {message && (
        <p
          role={message.kind === 'error' ? 'alert' : 'status'}
          className={`mt-3 text-sm ${message.kind === 'error' ? 'text-red-600 dark:text-red-400' : 'text-accent'}`}
        >
          {message.text}
        </p>
      )}
      <p className="mt-3 text-sm text-muted">
        {persisted === undefined
          ? ''
          : persisted
            ? 'Storage is persistent: the browser won’t clear it to free up space.'
            : 'The browser may clear this data if the device runs low on space. Export backups regularly.'}
      </p>

      <Dialog
        open={pending !== undefined}
        onClose={() => setPending(undefined)}
        title="Restore this backup?"
        footer={
          <>
            <button type="button" onClick={() => setPending(undefined)} className={buttonStyles.secondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void onRestore()} className={buttonStyles.danger}>
              Replace my data
            </button>
          </>
        }
      >
        {summary && (
          <div className="px-4 py-4 text-[15px]">
            <p>The backup contains:</p>
            <ul className="my-2 list-disc pl-6">
              <li>{summary.prayer} prayer topics</li>
              <li>{summary.collection} collections</li>
              <li>{summary.verses} saved verses</li>
              <li>{summary.bookmarks} bookmarks</li>
              {summary.wordAudioSurahs > 0 && (
                <li>{summary.wordAudioSurahs} surahs of word audio to download again (the audio isn’t in the file)</li>
              )}
              {summary.learnWords !== undefined && <li>{summary.learnWords} words studied in Learn</li>}
            </ul>
            <p className="font-bold">
              It will replace all your current topics, collections, bookmarks{summary.learnWords === undefined ? ' and settings' : ', settings and Learn progress'}.
            </p>
          </div>
        )}
      </Dialog>
    </Section>
  )
}

function AboutSection() {
  const { translationLanguage } = useSettings()
  const { arabic, wordAudio } = SOURCES
  const translation = SOURCES.translations[translationLanguage]
  return (
    <Section title="About">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
        <dt className="text-muted">Quran text</dt>
        <dd>
          <a href={arabic.url} target="_blank" rel="noreferrer" className="text-accent underline">
            {arabic.name}
          </a>
          <span className="block text-sm text-muted">{arabic.license}</span>
        </dd>
        <dt className="text-muted">Translation</dt>
        <dd>
          {translation.name}
          <span className="block text-sm text-muted">
            {translation.translator} · {translation.license}
          </span>
          {translation.note && <span className="block text-sm text-muted">{translation.note}</span>}
        </dd>
        <dt className="text-muted">Word audio</dt>
        <dd>
          <a href={wordAudio.url} target="_blank" rel="noreferrer" className="text-accent underline">
            {wordAudio.name}
          </a>
          <span className="block text-sm text-muted">{wordAudio.license}</span>
          <span className="block text-sm text-muted">{wordAudio.note}</span>
        </dd>
        <dt className="text-muted">Version</dt>
        <dd>
          {__APP_VERSION__} <span className="text-sm text-muted">(data {meta.version})</span>
        </dd>
      </dl>
    </Section>
  )
}
