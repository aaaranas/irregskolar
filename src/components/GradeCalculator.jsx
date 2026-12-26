import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FileDrop } from './FileDrop'
import { Icon } from './Icon'
import { percentToPoint, gradeRemark, PASSING_MAX } from '../lib/grades'
import { parseComponentText } from '../lib/gradeFileParser'

let _id = 0
const newComp = (over = {}) => ({ id: ++_id, name: '', weight: '', score: '', ...over })
const PASS_PERCENT = 60 // lowest band that maps to 3.00 in lib/grades.js

function compute(comps) {
  let weight = 0, points = 0
  for (const c of comps) {
    const w = Number(c.weight) || 0
    if (!w || c.score === '' || Number.isNaN(Number(c.score))) continue
    weight += w; points += w * Number(c.score)
  }
  if (!weight) return { pct: null }
  const pct = points / weight
  const left = 100 - weight
  return { pct, point: percentToPoint(pct), weight, left, needed: left > 0 ? (PASS_PERCENT * 100 - points) / left : null }
}

/** One subject's grade from weighted components. */
export function GradeCalculator() {
  const [comps, setComps] = useState(() => ['Quizzes', 'Exams', 'Final exam'].map(name => newComp({ name })))
  const [result, setResult] = useState(null)
  const change = next => { setComps(next); setResult(null) }
  const update = (id, patch) => change(cs => cs.map(c => (c.id === id ? { ...c, ...patch } : c)))
  const total = comps.reduce((sum, c) => sum + (Number(c.weight) || 0), 0)

  return (
    <div className="grid lg:grid-cols-[1fr_22rem] gap-x-10 gap-y-8 items-start">
      <div className="space-y-5">
        <FileDrop columns="component, weight and score" example="Quizzes, 30, 85" parse={parseComponentText} onRows={rows => change(rows.map(newComp))} />
        <div className="panel divide-y divide-line">
          <div className="hidden sm:flex gap-3 px-4 py-2 font-bold" aria-hidden="true">
            <span className="flex-1">Component</span><span className="w-24 shrink-0">Weight %</span><span className="w-24 shrink-0">Score %</span><span className="w-8 shrink-0" />
          </div>
          <AnimatePresence initial={false}>
            {comps.map(c => (
              <motion.div key={c.id} layout="position" exit={{ opacity: 0, x: -20 }} className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-2.5">
                <input value={c.name} onChange={e => update(c.id, { name: e.target.value })} placeholder="Component" aria-label="Component" className="field basis-full sm:basis-auto sm:flex-1" />
                <input type="number" min="0" max="100" value={c.weight} onChange={e => update(c.id, { weight: e.target.value })} placeholder="Weight" aria-label="Weight percent" className="field w-24 shrink-0 px-2" />
                <input type="number" min="0" max="100" step="0.01" value={c.score} onChange={e => update(c.id, { score: e.target.value })} placeholder="Score" aria-label="Score percent" className="field w-24 shrink-0 px-2" />
                <button onClick={() => change(cs => cs.filter(x => x.id !== c.id))} aria-label={`Remove ${c.name || 'row'}`} className="w-8 h-8 grid place-items-center rounded text-muted hover:text-failed hover:bg-sunken ml-auto"><Icon name="x" className="w-4 h-4" /></button>
              </motion.div>
            ))}
          </AnimatePresence>
          <div className="px-4 py-3 flex justify-between gap-4">
            <button onClick={() => change(cs => [...cs, newComp()])} className="link">Add a component</button>
            <span className={total && Math.round(total) !== 100 ? 'font-bold text-incomplete' : 'text-muted'}>Weights add up to {total}%{total && Math.round(total) !== 100 ? ', not 100%' : ''}</span>
          </div>
        </div>
        <button onClick={() => setResult(compute(comps))} className="btn-main w-full sm:w-auto px-7 py-3.5">Calculate grade</button>
      </div>

      <div aria-live="polite" className="lg:sticky lg:top-24">
        {!result ? <p className="text-muted">Your grade shows here after you calculate. Leave a score blank if you don't have it yet.</p>
          : result.pct == null ? <p className="font-bold text-failed">Give at least one component a weight and a score first.</p> : (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="bg-band p-6">
            <p className="font-bold">{result.left > 0 ? `So far, over ${result.weight}% of the grade` : 'Final grade'}</p>
            <p className="font-form text-5xl leading-none mt-2 tabular-nums">{result.point.toFixed(2)}</p>
            <p className="mt-2"><strong className={result.point <= PASSING_MAX ? 'text-passed' : 'text-failed'}>{gradeRemark(result.point)}</strong>, {result.pct.toFixed(2)}%</p>
            {result.needed != null && result.left > 0 && (
              <p className="border-t border-line pt-4 mt-4">
                {result.needed <= 0 ? <strong className="text-passed">You've already earned enough to pass.</strong>
                  : result.needed > 100 ? <strong className="text-failed">Passing would take more than 100% on what's left.</strong>
                  : <>You need <strong>{Math.ceil(result.needed)}%</strong> on the remaining {result.left}% to pass.</>}
              </p>
            )}
            <p className="text-sm text-muted mt-4">Uses a common percentage scale with 60% as passing. Your instructor's may differ.</p>
          </motion.div>
        )}
      </div>
    </div>
  )
}
