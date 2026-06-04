import { useState, useMemo } from 'react'
import { Icon } from './Icon'
import { POINT_GRADES, computeGwa, honorStanding, PASSING_MAX } from '../lib/grades'

let _id = 0
const newRow = (over = {}) => ({ id: ++_id, name: '', units: 3, grade: '', ...over })

/**
 * Semestral GWA calculator. Subjects can be preloaded from a curriculum term
 * or typed in manually; each subject is weighted by its units.
 *
 * @param {{ semesterGroups?: Array<{year, semester, subjects}> }} props
 */
export function GpaCalculator({ semesterGroups = [] }) {
  const [rows, setRows] = useState([newRow(), newRow(), newRow()])

  const { gwa, units } = useMemo(() => computeGwa(rows), [rows])
  const standing = honorStanding(gwa)

  const update = (id, patch) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...patch } : r)))
  const remove = id => setRows(rs => rs.filter(r => r.id !== id))
  const add = () => setRows(rs => [...rs, newRow()])

  function preload(e) {
    const idx = e.target.value
    if (idx === '') return
    const g = semesterGroups[Number(idx)]
    if (!g) return
    setRows(g.subjects.map(s => newRow({ name: `${s.code} — ${s.title}`, units: s.units, grade: '' })))
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Compute your semestral GWA. Each subject is weighted by its units — grades use UP's 0.25-step
        scale (1.00 highest, 3.00 lowest passing).
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {semesterGroups.length > 0 && (
          <select aria-label="Preload subjects from a semester" onChange={preload} defaultValue="" className="input sm:w-72 py-2">
            <option value="">Preload subjects from a term…</option>
            {semesterGroups.map((g, i) => (
              <option key={i} value={i}>
                {g.year ? `Year ${g.year}` : 'Unscheduled'}
                {g.semester === 3 ? ' · Midyear' : g.semester ? ` · Sem ${g.semester}` : ''} ({g.subjects.length})
              </option>
            ))}
          </select>
        )}
        <button onClick={add} className="btn-ghost py-2">
          <Icon name="check" className="w-4 h-4" /> Add subject
        </button>
      </div>

      {/* Rows */}
      <div className="card divide-y divide-slate-100 dark:divide-white/10">
        <div className="hidden sm:flex items-center gap-3 px-4 py-2 text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <span className="flex-1">Subject</span>
          <span className="w-16 text-center">Units</span>
          <span className="w-28 text-center">Grade</span>
          <span className="w-6" />
        </div>
        {rows.map(r => (
          <div key={r.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-2.5">
            <input
              value={r.name}
              onChange={e => update(r.id, { name: e.target.value })}
              placeholder="Subject name"
              aria-label="Subject name"
              className="input flex-1 min-w-[8rem] py-2"
            />
            <input
              type="number" min="0" step="1"
              value={r.units}
              onChange={e => update(r.id, { units: e.target.value })}
              aria-label="Units"
              className="input w-16 py-2 text-center"
            />
            <select
              value={r.grade}
              onChange={e => update(r.id, { grade: e.target.value })}
              aria-label="Grade"
              className="input w-28 py-2"
            >
              <option value="">—</option>
              {POINT_GRADES.map(g => (
                <option key={g} value={g}>{g.toFixed(2)}</option>
              ))}
            </select>
            <button onClick={() => remove(r.id)} aria-label="Remove subject" className="w-6 h-6 grid place-items-center text-slate-400 hover:text-red-500 shrink-0">
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Result */}
      <div className="card p-5 flex items-center justify-between bg-gradient-to-br from-brand-50 to-white dark:from-brand-500/10 dark:to-transparent">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300">Semestral GWA</p>
          <p className="text-4xl font-bold font-display text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {gwa != null ? gwa.toFixed(4) : '—'}
          </p>
          {gwa != null && (
            <p className={`text-xs mt-1 font-medium ${gwa <= PASSING_MAX ? 'text-brand-700 dark:text-brand-300' : 'text-red-600 dark:text-red-400'}`}>
              {gwa <= PASSING_MAX ? 'Passing standing' : 'Below passing'}
              {standing ? ` · ≈ ${standing}` : ''}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold tabular-nums text-slate-700 dark:text-slate-200">{units}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">total units</p>
        </div>
      </div>
    </div>
  )
}
