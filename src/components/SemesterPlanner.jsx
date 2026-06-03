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
      <p className="text-center text-sm text-gray-500 py-12">
        🎉 You've completed every subject in this program. Nothing left to plan!
      </p>
    )
  }

  return (
    <div className="space-y-6">
      {/* Controls + summary */}
      <div className="flex flex-wrap items-center gap-4 bg-white border border-gray-200 rounded-xl p-4">
        <label className="flex items-center gap-2 text-sm text-gray-600">
          Max units / semester
          <input
            type="number"
            min="3"
            max="30"
            value={maxUnits}
            onChange={e => setMaxUnits(Number(e.target.value) || 18)}
            className="w-16 border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={inferFromSequence}
            onChange={e => setInferFromSequence(e.target.checked)}
            className="rounded border-gray-300 text-green-600 focus:ring-green-500"
          />
          Follow recommended year/sem order when prerequisites are unknown
        </label>
        <div className="ml-auto text-sm text-gray-500">
          <span className="font-medium text-gray-700">{plan.totalRemainingSubjects}</span> subjects ·{' '}
          <span className="font-medium text-gray-700">{plan.totalRemainingUnits}</span> units ·{' '}
          <span className="font-medium text-green-700">
            {plan.termsToFinish} semester{plan.termsToFinish !== 1 ? 's' : ''} to finish
          </span>
        </div>
      </div>

      {plan.warnings.map((w, i) => (
        <p key={i} className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          ⚠️ {w}
        </p>
      ))}

      {/* Terms */}
      <div className="space-y-4">
        {plan.terms.map(term => (
          <div key={term.index} className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-green-50 px-4 py-2.5 flex items-center justify-between border-b border-green-100">
              <span className="font-semibold text-green-800 text-sm">
                {term.index === 1 ? 'Next semester' : term.label}
              </span>
              <span className="text-xs text-green-700">{term.units} units</span>
            </div>
            <ul className="divide-y divide-gray-100">
              {term.subjects.map(s => (
                <li key={s.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-medium text-sm text-gray-800">{s.code}</span>
                    <span className="text-sm text-gray-500 ml-2 truncate">{s.title}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs text-gray-400">
                    <span>Y{s.year_level} S{s.semester}</span>
                    <span className="text-gray-500">{s.units}u</span>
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
          <p className="text-xs text-gray-500 mb-2">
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
