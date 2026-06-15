import { useState, useMemo, useRef } from 'react'
import { Icon } from './Icon'
import { percentToPoint, gradeRemark, PASSING_MAX } from '../lib/grades'
import { parseGradeFile } from '../lib/gradeFileParser'

let _id = 0
const newComp = (over = {}) => ({ id: ++_id, name: '', weight: '', score: '', ...over })

/**
 * Per-subject grade calculator. Grade components can be uploaded from a CSV/text
 * file or entered manually; the weighted result is shown as a percentage and its
 * equivalent UP point grade.
 */
export function GradeCalculator() {
  const [subject, setSubject]       = useState('')
  const [comps, setComps]           = useState([
    newComp({ name: 'Quizzes' }),
    newComp({ name: 'Exams' }),
    newComp({ name: 'Final Exam' }),
  ])
  const [calculated, setCalc]       = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileRef = useRef(null)

  const result = useMemo(() => {
    let gradedWeight = 0
    let weightedScore = 0
    let totalWeight = 0
    for (const c of comps) {
      const w = Number(c.weight) || 0
      totalWeight += w
      const s = Number(c.score)
      if (!w || c.score === '' || Number.isNaN(s)) continue
      gradedWeight += w
      weightedScore += w * s
    }
    if (gradedWeight === 0) return { pct: null, totalWeight }
    const pct = weightedScore / gradedWeight
    return { pct, point: percentToPoint(pct), totalWeight }
  }, [comps])

  const update = (id, patch) => { setComps(cs => cs.map(c => (c.id === id ? { ...c, ...patch } : c))); setCalc(false) }
  const remove = id => { setComps(cs => cs.filter(c => c.id !== id)); setCalc(false) }
  const add    = () => { setComps(cs => [...cs, newComp()]); setCalc(false) }

  const weightOff = result.totalWeight > 0 && Math.round(result.totalWeight) !== 100

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError('')
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const parsed = parseGradeFile(ev.target.result)
        if (parsed.length === 0) { setUploadError('No rows found — check that the file has component, weight, and score columns.'); return }
        setComps(parsed.map(r => newComp(r)))
        setCalc(false)
      } catch {
        setUploadError('Could not read file.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Enter your grade breakdown — each component's weight (%) and your numerical score (0–100).
        We compute the weighted percentage and its equivalent UP point grade.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="Subject (optional, e.g. CMSC 123)"
          aria-label="Subject name"
          className="input sm:w-80"
        />

        {/* File upload */}
        <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/plain,text/csv" className="hidden" onChange={handleFile} />
        <button onClick={() => fileRef.current?.click()} className="btn-ghost py-2">
          <Icon name="upload" className="w-4 h-4" /> Upload grades file
        </button>
      </div>

      {/* Upload hint */}
      <div className={`text-xs rounded-lg px-3 py-2 ${uploadError ? 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400' : 'bg-slate-50 text-slate-500 dark:bg-white/5 dark:text-slate-400'}`}>
        {uploadError
          ? uploadError
          : 'Accepted: CSV or plain-text file with columns Component, Weight (%), Score (0–100).'}
      </div>

      {/* Components */}
      <div className="card divide-y divide-slate-100 dark:divide-white/10">
        <div className="hidden sm:flex items-center gap-3 px-4 py-2 text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <span className="flex-1">Component</span>
          <span className="w-24 text-center">Weight %</span>
          <span className="w-24 text-center">Score</span>
          <span className="w-6" />
        </div>
        {comps.map(c => (
          <div key={c.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-2.5">
            <input
              value={c.name}
              onChange={e => update(c.id, { name: e.target.value })}
              placeholder="e.g. Quizzes"
              aria-label="Component name"
              className="input flex-1 min-w-[8rem] py-2"
            />
            <input
              type="number" min="0" max="100"
              value={c.weight}
              onChange={e => update(c.id, { weight: e.target.value })}
              placeholder="30"
              aria-label="Weight percent"
              className="input w-24 py-2 text-center"
            />
            <input
              type="number" min="0" max="100" step="0.01"
              value={c.score}
              onChange={e => update(c.id, { score: e.target.value })}
              placeholder="—"
              aria-label="Score"
              className="input w-24 py-2 text-center"
            />
            <button onClick={() => remove(c.id)} aria-label="Remove component" className="w-6 h-6 grid place-items-center text-slate-400 hover:text-red-500 shrink-0">
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>
        ))}
        <div className="flex items-center justify-between px-4 py-2.5">
          <button onClick={add} className="text-sm text-brand-700 dark:text-brand-300 hover:text-brand-800 font-medium">+ Add component</button>
          <span className={`text-xs font-medium ${weightOff ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}>
            Total weight: {result.totalWeight || 0}%{weightOff ? ' (should be 100%)' : ''}
          </span>
        </div>
      </div>

      {/* Calculate button */}
      <button onClick={() => setCalc(true)} className="btn-primary w-full sm:w-auto">
        <Icon name="calculator" className="w-4 h-4" /> Calculate Grade
      </button>

      {/* Result */}
      {calculated && (
        <div className="card p-5 flex items-center justify-between bg-gradient-to-br from-brand-50 to-white dark:from-brand-500/10 dark:to-transparent animate-fade-in-up">
          <div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {subject ? `Grade for ${subject}` : 'Computed grade'}
            </p>
            <p className="text-4xl font-bold font-display text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {result.pct != null ? `${result.pct.toFixed(2)}%` : '—'}
            </p>
            {result.pct != null && (
              <p className={`text-xs mt-1 font-medium ${result.point <= PASSING_MAX ? 'text-brand-700 dark:text-brand-300' : 'text-red-600 dark:text-red-400'}`}>
                {gradeRemark(result.point)}
              </p>
            )}
            {result.pct == null && (
              <p className="text-xs mt-1 text-slate-500 dark:text-slate-400">Enter scores above to compute.</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold font-display tabular-nums text-slate-700 dark:text-slate-200">
              {result.point != null ? result.point.toFixed(2) : '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">point grade</p>
          </div>
        </div>
      )}
    </div>
  )
}
