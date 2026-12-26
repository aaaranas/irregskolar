import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FileDrop } from './FileDrop'
import { Icon } from './Icon'
import { POINT_GRADES, PASSING_MAX, computeGwa, countsInGwa, gradeNeeded, honorStanding } from '../lib/grades'
import { parseGpaText } from '../lib/gradeFileParser'
import { isDone, termLabel } from '../lib/status'
import { useCurriculum } from '../views/CurriculumContext'

let _id = 0
const newRow = (over = {}) => ({ id: ++_id, name: '', units: 3, grade: '', ...over })
const rowFor = (s, grade = '') => newRow({ name: `${s.code}: ${s.title}`, units: s.units, grade })
const TARGETS = [[1.2, 'Summa cum laude, 1.20'], [1.45, 'Magna cum laude, 1.45'], [1.75, 'Cum laude, 1.75'], [2, '2.00'], [2.5, '2.50']]

/** 1.00 to 5.00 as a scale, with the honors and passing cut-offs marked. */
function GwaScale({ gwa }) {
  const x = g => ((g - 1) / 4) * 100
  return (
    <div className="relative h-20 mt-4" aria-hidden="true">
      <div className="absolute inset-x-0 top-8 h-3 rounded-full bg-sunken overflow-hidden">
        <div className="h-full bg-passed/40" style={{ width: `${x(3)}%` }} />
        <div className="absolute inset-y-0 left-0 bg-mark" style={{ width: `${x(1.75)}%` }} />
      </div>
      {[1, 1.75, 3, 5].map(g => (
        <span key={g} style={{ left: `${x(g)}%` }} className={`absolute top-[3.1rem] text-sm text-muted tabular-nums ${g === 1 ? '' : g === 5 ? '-translate-x-full' : '-translate-x-1/2'}`}>{g.toFixed(2)}</span>
      ))}
      <motion.div className="absolute top-1 w-0.5 h-12 bg-ink" initial={{ left: '100%' }} animate={{ left: `${x(gwa)}%` }} transition={{ type: 'spring', stiffness: 60, damping: 14 }}>
        <span className="absolute -left-[7px] top-6 w-4 h-4 rounded-full bg-surface border-4 border-ink" />
      </motion.div>
    </div>
  )
}

export function GwaCalculator() {
  const { terms, allSubjects, records } = useCurriculum()
  const [rows, setRows] = useState(() => [newRow(), newRow(), newRow()])
  const [result, setResult] = useState(null)
  const [target, setTarget] = useState(1.75)
  const [unitsLeft, setUnitsLeft] = useState(() =>
    allSubjects.filter(s => countsInGwa(s.code) && !isDone(records[s.id]?.status)).reduce((sum, s) => sum + (s.units || 0), 0) || 18)

  const change = next => { setRows(next); setResult(null) }
  const update = (id, patch) => change(rs => rs.map(r => (r.id === id ? { ...r, ...patch } : r)))

  const recorded = allSubjects.filter(s => POINT_GRADES.includes(Number(records[s.id]?.grade)) && countsInGwa(s.code))
  function load(e) {
    const v = e.target.value
    if (v === 'saved') change(recorded.map(s => rowFor(s, Number(records[s.id].grade))))
    else if (v !== '') change(terms[Number(v)].subjects.filter(s => countsInGwa(s.code)).map(s => {
      const g = Number(records[s.id]?.grade)
      return rowFor(s, POINT_GRADES.includes(g) ? g : '')
    }))
  }

  const standing = result && honorStanding(result.gwa)
  const need = result && gradeNeeded(result.gwa, result.units, Number(unitsLeft), target)

  return (
    <div className="grid lg:grid-cols-[1fr_22rem] gap-x-10 gap-y-8 items-start">
      <div className="space-y-5">
        <FileDrop columns="subject, units and grade" example="CMSC 11, 3, 1.25" parse={parseGpaText}
          onRows={parsed => change(parsed.map(newRow))} />
        {(terms.length > 0) && (
          <div>
            <select aria-label="Fill in subjects from your curriculum" onChange={load} value="" className="field sm:w-80">
              <option value="">Fill in from my curriculum…</option>
              {recorded.length > 0 && <option value="saved">All saved grades ({recorded.length})</option>}
              {terms.map((t, i) => <option key={t.key} value={i}>{termLabel(t.year, t.semester)}</option>)}
            </select>
            <p className="text-muted mt-1.5">PE and NSTP are left out because they don't count in the GWA.</p>
          </div>
        )}

        <div className="panel divide-y divide-line">
          <div className="hidden sm:flex gap-3 px-4 py-2 font-bold" aria-hidden="true">
            <span className="flex-1">Subject</span><span className="w-16 shrink-0">Units</span><span className="w-24 shrink-0">Grade</span><span className="w-8 shrink-0" />
          </div>
          <AnimatePresence initial={false}>
            {rows.map(r => (
              <motion.div key={r.id} layout="position" exit={{ opacity: 0, x: -20 }} className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-2.5">
                <input value={r.name} onChange={e => update(r.id, { name: e.target.value })} placeholder="Subject" aria-label="Subject" className="field basis-full sm:basis-auto sm:flex-1" />
                <input type="number" min="0" step="1" value={r.units} onChange={e => update(r.id, { units: e.target.value })} aria-label="Units" className="field w-16 shrink-0 px-2" />
                <select value={r.grade} onChange={e => update(r.id, { grade: e.target.value })} aria-label="Grade" className="field w-24 shrink-0 px-2">
                  <option value="">None</option>
                  {POINT_GRADES.map(g => <option key={g} value={g}>{g.toFixed(2)}</option>)}
                </select>
                <button onClick={() => change(rs => rs.filter(x => x.id !== r.id))} aria-label={`Remove ${r.name || 'row'}`} className="w-8 h-8 grid place-items-center rounded text-muted hover:text-failed hover:bg-sunken ml-auto"><Icon name="x" className="w-4 h-4" /></button>
              </motion.div>
            ))}
          </AnimatePresence>
          <div className="px-4 py-3"><button onClick={() => change(rs => [...rs, newRow()])} className="link">Add a subject</button></div>
        </div>
        <button onClick={() => setResult(computeGwa(rows))} className="btn-main w-full sm:w-auto px-7 py-3.5">Calculate GWA</button>
      </div>

      <div aria-live="polite" className="lg:sticky lg:top-24">
        {!result ? <p className="text-muted">Your GWA shows here after you calculate. Rows without a grade are skipped.</p>
          : result.gwa == null ? <p className="font-bold text-failed">Give at least one subject a grade and units first.</p> : (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="bg-band p-6">
            <p className="font-bold">GWA over {result.units} units</p>
            <p className="font-form text-5xl leading-none mt-2 tabular-nums">{result.gwa.toFixed(4)}</p>
            <p className={`mt-2 font-bold ${result.gwa <= PASSING_MAX ? 'text-passed' : 'text-failed'}`}>{standing || (result.gwa <= PASSING_MAX ? 'Passing' : 'Below passing')}</p>
            <GwaScale gwa={result.gwa} />
            <div className="border-t border-line pt-5 mt-3 space-y-3">
              <h3 className="subtitle">What would it take?</h3>
              <label className="block">I want to finish with
                <select value={target} onChange={e => setTarget(Number(e.target.value))} className="field mt-1">{TARGETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              </label>
              <label className="flex items-center justify-between gap-3">Graded units left
                <input type="number" min="1" value={unitsLeft} onChange={e => setUnitsLeft(e.target.value)} className="field w-20 px-2" />
              </label>
              {need && <p className="leading-snug">
                {need.state === 'possible' && <>Average <strong className="font-form text-2xl align-middle tabular-nums">{(Math.floor(need.needed * 100) / 100).toFixed(2)}</strong> or better from here.</>}
                {need.state === 'secured' && <strong className="text-passed">Any passing grades from here will get you there.</strong>}
                {need.state === 'impossible' && <strong className="text-failed">Out of reach, even with straight 1.00s.</strong>}
              </p>}
              <p className="text-sm text-muted">Treats the subjects above as all your grades so far. Honors have other rules too, so confirm with your college.</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
