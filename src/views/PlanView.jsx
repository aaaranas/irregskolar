import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { generatePlan, planToText, simulateFailure } from '../lib/planner'
import { Stamp } from '../components/Stamp'
import { useToast } from '../components/Toast'
import { termShort } from '../lib/status'
import { useCurriculum } from './CurriculumContext'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export function PlanView() {
  const { allSubjects, prerequisites, studentSubjects, hasPrereqs, openSubject } = useCurriculum()
  const toast = useToast()
  const [maxUnits, setMaxUnits] = useState(18)
  // Without prerequisite data the recommended order is the only thing keeping the plan sensible.
  const [inferFromSequence, setInfer] = useState(!hasPrereqs)
  const [failId, setFailId] = useState('')

  const options = useMemo(() => ({ maxUnits, inferFromSequence }), [maxUnits, inferFromSequence])
  const plan = useMemo(() => generatePlan(allSubjects, prerequisites, studentSubjects, options), [allSubjects, prerequisites, studentSubjects, options])
  const nextTerm = plan.terms[0]?.subjects ?? []
  const failed = nextTerm.find(s => s.id === failId)
  const outcome = useMemo(
    () => failed && simulateFailure(allSubjects, prerequisites, studentSubjects, failed.id, options),
    [failed, allSubjects, prerequisites, studentSubjects, options])
  const delayed = new Map(outcome?.delayed.map(d => [d.subject.id, d.to]))

  async function copy() {
    try { await navigator.clipboard.writeText(planToText(plan)); toast('Plan copied. Paste it anywhere.') }
    catch { toast('Your browser blocked copying. Try Print instead.', 'error') }
  }

  if (plan.totalRemainingSubjects === 0) {
    return <><h1 className="title">Plan</h1><p className="mt-3 text-lg">Every subject is passed, credited or enrolled. There's nothing left to plan.</p></>
  }

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">Plan</h1>
          <p className="text-lg mt-2">{plural(plan.totalRemainingSubjects, 'subject')} and {plan.totalRemainingUnits} units fit in <strong>{plural(plan.termsToFinish, 'term')}</strong>.</p>
        </div>
        <div className="flex gap-2 no-print">
          <button onClick={copy} className="btn-plain">Copy plan</button>
          <button onClick={() => window.print()} className="btn-plain">Print</button>
        </div>
      </header>

      <div className="grid print:!block lg:grid-cols-[19rem_1fr] gap-10 mt-8 items-start">
        <aside className="no-print lg:sticky lg:top-24 space-y-8">
          <div>
            <label htmlFor="max-units" className="flex items-baseline justify-between font-bold">Most units per term <span className="font-form text-2xl tabular-nums">{maxUnits}</span></label>
            <input id="max-units" type="range" min="6" max="27" value={maxUnits} onChange={e => setMaxUnits(Number(e.target.value))} className="w-full mt-2 accent-[rgb(var(--pen))]" />
          </div>
          <label className="flex gap-3 cursor-pointer">
            <input type="checkbox" checked={inferFromSequence} onChange={e => setInfer(e.target.checked)} className="mt-1 w-5 h-5 shrink-0 accent-[rgb(var(--pen))]" />
            <span>Finish each recommended term before starting the next<span className="block text-muted">Safer if prerequisites are missing, but usually slower.</span></span>
          </label>
          <div className="border-t-2 border-print pt-4">
            <label htmlFor="what-if" className="subtitle block">What if I fail…</label>
            <select id="what-if" value={failed ? failId : ''} onChange={e => setFailId(e.target.value)} className="field mt-2">
              <option value="">Pick one from next term</option>
              {nextTerm.map(s => <option key={s.id} value={s.id}>{s.code}</option>)}
            </select>
            <div aria-live="polite">
              <AnimatePresence mode="wait">
                {outcome && (
                  <motion.div key={failId + maxUnits + inferFromSequence} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4">
                    <p className={`font-form text-2xl leading-tight ${outcome.extraTerms > 0 ? 'text-failed' : 'text-passed'}`}>
                      {outcome.extraTerms > 0 ? `+${plural(outcome.extraTerms, 'term')}` : 'No extra terms'}
                    </p>
                    <p className="mt-1.5">
                      {outcome.extraTerms > 0 ? `You'd finish in ${outcome.termsToFinish} terms instead of ${plan.termsToFinish}.` : `You'd still finish in ${plural(outcome.termsToFinish, 'term')}.`}{' '}
                      {plural(delayed.size, 'subject')} would move later. They're marked in the plan.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </aside>

        <div>
          {plan.unscheduled.length > 0 && (
            <div role="alert" className="border-2 border-failed rounded-sheet p-4 mb-8">
              <p className="font-bold text-failed">These couldn't be placed: {plan.unscheduled.map(s => s.code).join(', ')}</p>
              <p className="mt-1">Their prerequisites are missing or depend on each other. Check them in the study plan.</p>
            </div>
          )}
          <p className="hidden print:block mb-4">Made with IrregSkolar. This is a personal plan, not an official UP document.</p>
          <ol className="space-y-7">
            {plan.terms.map(term => (
              <li key={term.index} className={`panel print-keep mr-2.5 ${term.index === 1 ? 'copies !mb-10' : ''}`}>
                <h2 className="flex items-baseline justify-between px-4 pt-3 pb-1.5 border-b-2 border-print">
                  <span className="font-form text-2xl leading-none text-print">{term.index === 1 ? 'Next term' : `Term ${term.index}`}</span>
                  <span className="tabular-nums">{term.units} units</span>
                </h2>
                <ul className="divide-y divide-line">
                  {term.subjects.map(s => (
                    <motion.li layout="position" layoutId={`plan-${s.id}`} key={s.id}>
                      <button onClick={() => openSubject(s.id)} className="w-full flex items-center gap-3 py-2.5 px-4 text-left hover:bg-sunken">
                        <span className="flex-1 min-w-0"><strong>{s.code}</strong> <span className="text-muted">{s.title}</span></span>
                        {delayed.has(s.id) && (
                          <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-bold text-failed whitespace-nowrap">
                            {s.id === failId ? 'retake in' : 'moves to'} term {delayed.get(s.id)}
                          </motion.span>
                        )}
                        <span className="hidden sm:inline text-muted tabular-nums" title="Recommended term">{termShort(s.year_level, s.semester)}</span>
                        <span className="w-8 text-right tabular-nums text-muted">{s.units}u</span>
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </li>
            ))}
            <li className="text-center py-4"><Stamp className="text-passed text-4xl border-4">Graduate</Stamp></li>
          </ol>
        </div>
      </div>
    </div>
  )
}
