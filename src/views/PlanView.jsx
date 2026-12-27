import { useMemo, useState } from 'react'
import { planToText, simulateFailure } from '../lib/planner'
import { useToast } from '../components/Toast'
import { useCurriculum } from './CurriculumContext'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export function PlanView({ go, setLoad }) {
  const { allSubjects, prerequisites, studentSubjects, plan, cap, setCap, inOrder, setInOrder, openSubject } = useCurriculum()
  const toast = useToast()
  const enrolledNow = studentSubjects.some(r => r.status === 'enrolled')
  const [failId, setFailId] = useState(null)

  const failed = plan.terms[0]?.subjects.find(s => s.id === failId)
  const outcome = useMemo(
    () => failed && simulateFailure(allSubjects, prerequisites, studentSubjects, failed.id, { maxUnits: Number(cap) || 18, inferFromSequence: inOrder }),
    [failed, allSubjects, prerequisites, studentSubjects, cap, inOrder])
  const moves = new Map(outcome?.delayed.map(d => [d.subject.id, d.to]))

  async function copy() {
    try { await navigator.clipboard.writeText(planToText(plan)); toast('Plan copied.') }
    catch { toast('Your browser blocked copying. Print it instead.') }
  }

  if (plan.totalRemainingSubjects === 0) {
    return <><h1 className="title">Nothing left to plan</h1><p className="mt-2">Every subject is passed, credited or being taken now.</p></>
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">{plural(plan.termsToFinish, 'more term')} {enrolledNow ? 'after this one' : 'to finish'}</h1>
          <p className="mt-2">The quickest order for your {plural(plan.totalRemainingSubjects, 'remaining subject')}, {plan.totalRemainingUnits} units.</p>
          <p className="hidden print:block mt-2">Made with IrregSkolar. This is a personal plan, not an official UP document.</p>
        </div>
        <div className="no-print flex gap-5"><button onClick={copy} className="link">Copy as text</button><button onClick={() => window.print()} className="link">Print</button></div>
      </div>

      <div className="no-print flex flex-wrap items-center gap-x-10 gap-y-3 border-y border-ink py-3 mt-5">
        <label className="flex items-center gap-3">Up to <input type="number" min="3" max="30" value={cap} onChange={e => setCap(e.target.value)} aria-label="Most units per term" className="field w-20 px-2 py-1.5" /> units a term</label>
        <label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" checked={inOrder} onChange={e => setInOrder(e.target.checked)} className="w-5 h-5 accent-[rgb(var(--ink))]" /> Finish each recommended term before the next</label>
      </div>

      {plan.unscheduled.length > 0 && (
        <p role="alert" className="mt-5 text-failed"><strong>Couldn't place {plan.unscheduled.map(s => s.code).join(', ')}.</strong> Their prerequisites are missing or depend on each other, so check the study plan.</p>
      )}

      <div aria-live="polite" className="no-print">
        {outcome && (
          <div className="sticky top-16 z-10 mt-5 bg-band px-4 py-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <p><strong>If you fail {failed.code}:</strong>{' '}
              {outcome.extraTerms > 0 ? <strong className="text-failed">{plural(outcome.extraTerms, 'extra term')}, {outcome.termsToFinish} in all.</strong> : <strong className="text-ink">no extra terms.</strong>}{' '}
              {plural(moves.size, 'subject')} would move later, shown in red.</p>
            <button onClick={() => setFailId(null)} className="link">Back to the plan</button>
          </div>
        )}
      </div>

      <ol className="mt-8 grid md:grid-cols-2 xl:grid-cols-3 print:grid-cols-2 gap-x-10 gap-y-10">
        {plan.terms.map(term => (
          <li key={term.index} className={`print-keep ${term.index === 1 ? 'md:col-span-2 xl:col-span-3 print:col-span-2' : ''}`}>
            <h2 className="flex items-baseline justify-between gap-4 bg-band px-3 py-2 border-b border-ink">
              <span className="font-form text-xl leading-none">{term.index === 1 ? 'Next term' : `Term ${term.index}`}</span><span className="tabular-nums">{term.units} units</span>
            </h2>
            <ul>
              {term.subjects.map(s => (
                <li key={s.id} className="flex items-center gap-3 border-b border-line px-3">
                  <button onClick={() => openSubject(s.id)} className="flex-1 min-w-0 py-2 text-left hover:underline underline-offset-4"><strong className="mr-2">{s.code}</strong><span className="text-muted">{s.title}</span></button>
                  {moves.has(s.id) && <strong className="text-failed whitespace-nowrap">{s.id === failId ? 'retake in' : 'to'} term {moves.get(s.id)}</strong>}
                  {term.index === 1 && !failed && <button onClick={() => setFailId(s.id)} aria-label={`What if I fail ${s.code}?`} className="no-print link text-sm whitespace-nowrap">What if I fail?</button>}
                  <span className="tabular-nums text-muted">{s.units}</span>
                </li>
              ))}
            </ul>
            {term.index === 1 && <button onClick={() => { setLoad(new Set(term.subjects.map(s => s.id))); go('next') }} className="no-print btn-main mt-4">Use this as my next load</button>}
          </li>
        ))}
      </ol>
    </div>
  )
}
