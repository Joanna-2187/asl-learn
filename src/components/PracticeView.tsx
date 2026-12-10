import { useMemo, useState } from 'react'
import { CATEGORIES, CATEGORIES_BY_ID, SIGNS_BY_ID } from '../data/signs.ts'
import type { CategoryId } from '../data/signs.ts'
import { useCameraScoring } from '../hooks/useCameraScoring.ts'
import { getLetterProgress, getOverallStats, loadProgress, recordAttempt, saveProgress } from '../lib/progress.ts'
import { loadSettings, saveSettings } from '../lib/settings.ts'
import type { Settings } from '../lib/settings.ts'
import type { ProgressMap } from '../lib/types.ts'
import { CameraPanel, DataControls, FeedbackCard, SettingsBar } from './panels.tsx'
import { ReferenceMedia } from './ReferenceMedia.tsx'

export function PracticeView() {
  const [selected, setSelected] = useState<string>('A')
  const [categoryId, setCategoryId] = useState<CategoryId>('alphabet')
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress())
  const [settings, setSettings] = useState<Settings>(() => loadSettings())

  const target = SIGNS_BY_ID[selected]
  const category = CATEGORIES_BY_ID[categoryId]
  const categoryIds = useMemo(() => category.signs.map((s) => s.letter), [category])
  const cam = useCameraScoring(target, settings)
  const overall = useMemo(() => getOverallStats(progress, categoryIds), [progress, categoryIds])
  const letterProgress = getLetterProgress(progress, selected)

  function updateSettings(next: Settings) {
    setSettings(next)
    saveSettings(next)
  }

  function chooseCategory(id: CategoryId) {
    const first = CATEGORIES_BY_ID[id].signs[0]
    if (!first) return
    setCategoryId(id)
    setSelected(first.letter)
  }

  function handleRecord(pass: boolean) {
    setProgress((prev) => recordAttempt(prev, selected, pass))
  }

  return (
    <div>
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">ASL Practice</h1>
          <p className="mt-1 text-sm text-slate-400">{category.blurb}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm text-slate-300">
          Progress: <span className="font-medium text-white">{overall.passed}</span>/{overall.total} {category.label.toLowerCase()} passed · {overall.practiced} practiced
        </div>
      </header>

      <div className="mb-6">
        <SettingsBar settings={settings} onChange={updateSettings} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="space-y-4">
          <CameraPanel cam={cam} />
          <div>
            <FeedbackCard target={target} score={cam.score} />
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleRecord(true)}
                  className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
                >
                  Mark pass
                </button>
                <button
                  type="button"
                  onClick={() => handleRecord(false)}
                  className="rounded-md bg-slate-700 px-3 py-2 text-sm font-medium text-white hover:bg-slate-600"
                >
                  Mark try again
                </button>
                <span className="self-center text-xs text-slate-400">Live scoring updates continuously; use buttons to record your attempt.</span>
              </div>
              <div className="mt-3 text-xs text-slate-400">
                Attempts: {letterProgress.attempts} · Passes: {letterProgress.passes} · Last: {letterProgress.lastResult ?? '—'}
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-medium text-white">{categoryId === 'alphabet' ? `Letter ${target.label}` : target.label}</h2>
              <span className="text-sm text-slate-400">{target.motion ? 'Self-graded' : 'Camera-scored'}</span>
            </div>
            <ReferenceMedia sign={target} />
            <p className="mt-3 text-sm text-slate-200">{target.description}</p>
            {(target.handshapeTip || target.palmTip) && (
              <div className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
                {target.handshapeTip && (
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
                    <div className="mb-1 font-medium text-slate-100">Handshape tip</div>
                    <div>{target.handshapeTip}</div>
                  </div>
                )}
                {target.palmTip && (
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
                    <div className="mb-1 font-medium text-slate-100">Palm tip</div>
                    <div>{target.palmTip}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-medium text-white">Signs</h2>
              <span className="text-xs text-slate-400">{category.signs.length} in {category.label}</span>
            </div>
            <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Sign categories">
              {CATEGORIES.map((c) => {
                const empty = c.signs.length === 0
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={c.id === categoryId}
                    disabled={empty}
                    onClick={() => chooseCategory(c.id)}
                    title={empty ? 'Coming soon' : c.blurb}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      c.id === categoryId
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-slate-700 text-slate-300 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-700'
                    }`}
                  >
                    {c.label}
                    <span className="ml-1.5 text-slate-400">{empty ? 'soon' : c.signs.length}</span>
                  </button>
                )
              })}
            </div>
            <div className={`grid gap-2 ${category.gridClass}`}>
              {category.signs.map((sign) => {
                const letter = sign.letter
                const p = getLetterProgress(progress, letter)
                const active = letter === selected
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => setSelected(letter)}
                    className={`relative rounded-md border px-1 py-2 text-sm font-semibold transition ${
                      active ? 'border-cyan-400 bg-cyan-500/20 text-white' : 'border-slate-700 bg-slate-950/40 text-slate-200 hover:border-slate-500'
                    }`}
                    title={`${sign.label}: ${p.attempts} attempts, ${p.passes} passes`}
                  >
                    {sign.label}
                    <span
                      className={`absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${
                        p.passes > 0 ? 'bg-emerald-400' : p.attempts > 0 ? 'bg-amber-400' : 'bg-slate-700'
                      }`}
                    />
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Passed</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> Practiced</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-700" /> Not tried</span>
            </div>
          </div>

          <DataControls
            progress={progress}
            onImport={(p) => {
              saveProgress(p)
              setProgress(p)
            }}
          />
        </section>
      </div>
    </div>
  )
}
