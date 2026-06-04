import { useState, useMemo } from 'react'
import { Icon } from './Icon'
import { percentToPoint, gradeRemark, PASSING_MAX } from '../lib/grades'

let _id = 0
const newComp = (over = {}) => ({ id: ++_id, name: '', weight: '', score: '', ...over })

/**
 * Per-subject grade calculator. The user enters grade components (e.g. Quizzes
 * 30%), each with a numerical score; the weighted result is shown as a percentage
 * and its equivalent UP point grade.
 */
export function GradeCalculator() {
  const [subject, setSubject] = useState('')
  const [comps, setComps] = useState([
    newComp({ name: 'Quizzes' }),
    newComp({ name: 'Exams' }),
    newComp({ name: 'Final Exam' }),
  ])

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

  const update = (id, patch) => setComps(cs => cs.map(c => (c.id === id ? { ...c, ...patch } : c)))
  const remove = id => setComps(cs => cs.filter(c => c.id !== id))
  const add = () => setComps(cs => [...cs, newComp()])

  const weightOff = result.totalWeight > 0 && Math.round(result.totalWeight) !== 100

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Enter your grade breakdown — each component's weight (%) and your numerical score (0–100).
        We compute the weighted percentage and its equivalent UP point grade.
      </p>

      <input
        value={subject}
        onChange={e => setSubject(e.target.value)}
        placeholder="Subject (optional, e.g. CMSC 123)"
        aria-label="Subject name"
        className="input sm:w-80"
      />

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

      {/* Result */}
      <div className="card p-5 flex items-center justify-between bg-gradient-to-br from-brand-50 to-white dark:from-brand-500/10 dark:to-transparent">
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
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold font-display tabular-nums text-slate-700 dark:text-slate-200">
            {result.point != null ? result.point.toFixed(2) : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">point grade</p>
        </div>
      </div>
    </div>
  )
}
