import { useMemo, useState } from 'react'
import { generatePlan } from '../lib/planner'

/**
 * Shows the recommended term-by-term plan for the student's remaining subjects.
 *
 * @param {{ allSubjects, prerequisites, studentSubjects }} props
 */
export function SemesterPlanner({ allSubjects, prerequisites, studentSubjects }) {
  const [maxUnits, setMaxUnits] = useState(18)
  const [inferFromSequence, setInferFromSequence] = useState(true)

  const plan = useMemo(
    () => generatePlan(allSubjects, prerequisites, studentSubjects, { maxUnits, inferFromSequence }),
    [allSubjects, prerequisites, studentSubjects, maxUnits, inferFromSequence]
  )

  if (plan.totalRemainingSubjects === 0) {
    return (
      <p className="text-center text-sm text-slate-600 dark:text-slate-300 py-12">
        You've completed every subject in this program. Nothing left to plan.
      </p>
    )
  }

  return (
    <div className="space-y-6">
      {/* Controls + summary */}
      <div className="flex flex-wrap items-center gap-4 card p-4">
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          Max units / semester
          <input
            type="number"
            min="3"
            max="30"
            value={maxUnits}
            aria-label="Maximum units per semester"
            onChange={e => setMaxUnits(Number(e.target.value) || 18)}
            className="w-16 border border-slate-300 dark:border-slate-600 dark:bg-slate-800 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={inferFromSequence}
            onChange={e => setInferFromSequence(e.target.checked)}
            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Follow recommended year/sem order when prerequisites are unknown
        </label>
        <div className="ml-auto text-sm text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{plan.totalRemainingSubjects}</span> subjects ·{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-200">{plan.totalRemainingUnits}</span> units ·{' '}
          <span className="font-semibold text-brand-700">
            {plan.termsToFinish} semester{plan.termsToFinish !== 1 ? 's' : ''} to finish
          </span>
        </div>
      </div>

      {plan.warnings.map((w, i) => (
        <p key={i} className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg px-3 py-2">
          {w}
        </p>
      ))}

      {/* Terms */}
      <div className="space-y-4">
        {plan.terms.map(term => (
          <div key={term.index} className="card overflow-hidden">
            <div className="bg-brand-50 dark:bg-brand-500/10 px-4 py-2.5 flex items-center justify-between border-b border-brand-100 dark:border-white/10">
              <span className="font-semibold text-brand-800 dark:text-brand-200 text-sm flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-brand-700 dark:bg-brand-600 text-white text-xs flex items-center justify-center font-bold">
                  {term.index}
                </span>
                {term.index === 1 ? 'Next semester' : term.label}
              </span>
              <span className="text-xs font-medium text-brand-700 dark:text-brand-300 bg-white/70 dark:bg-white/10 rounded-full px-2 py-0.5">{term.units} units</span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-white/10">
              {term.subjects.map(s => (
                <li key={s.id} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <span className="font-medium text-sm text-slate-800 dark:text-slate-100">{s.code}</span>
                    <span className="text-sm text-slate-600 dark:text-slate-300 ml-2 truncate">{s.title}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    <span>Y{s.year_level} S{s.semester}</span>
                    <span className="text-slate-600 dark:text-slate-300 font-medium">{s.units}u</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {plan.unscheduled.length > 0 && (
        <div className="border border-red-200 rounded-xl p-4">
          <p className="text-sm font-medium text-red-700 mb-2">Couldn't place these subjects</p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
            Their prerequisites are missing, circular, or never satisfied by the rest of the plan.
            Check their prerequisite data.
          </p>
          <div className="flex flex-wrap gap-2">
            {plan.unscheduled.map(s => (
              <span key={s.id} className="text-xs bg-red-50 text-red-700 border border-red-200 rounded px-2 py-1">
                {s.code}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
