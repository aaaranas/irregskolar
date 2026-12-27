import { useMemo, useRef, useState } from 'react'
import { Connections } from '../components/Connections'
import { SubjectTile } from '../components/SubjectTile'
import { TraceSummary } from '../components/TraceSummary'
import { useTrace } from '../hooks/useTrace'
import { useWide } from '../hooks/useWide'
import { STATUS } from '../lib/status'
import { planToText, simulateFailure } from '../lib/planner'
import { useToast } from '../components/Toast'
import { useCurriculum } from './CurriculumContext'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export function PlanView({ go, setLoad }) {
  const { allSubjects, prerequisites, studentSubjects, plan, cap, setCap, inOrder, setInOrder, openSubject, statusOf } = useCurriculum()
  const toast = useToast()
  const enrolledNow = studentSubjects.some(r => r.status === 'enrolled')
  const wide = useWide()
  const board = useRef(null)
  const [failId, setFailId] = useState(null)

  const failed = plan.terms[0]?.subjects.find(s => s.id === failId)
  const outcome = useMemo(
    () => failed && simulateFailure(allSubjects, prerequisites, studentSubjects, failed.id, { maxUnits: Number(cap) || 18, inferFromSequence: inOrder }),
    [failed, allSubjects, prerequisites, studentSubjects, cap, inOrder])
  const moves = new Map(outcome?.delayed.map(d => [d.subject.id, d.to]))

  const { trace, events } = useTrace({ enabled: wide && !failed })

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
        {plan.terms.length > 0 && (
          <label className="flex items-center gap-3">What if I fail
            <select value={failed ? failId : ''} onChange={e => setFailId(e.target.value || null)} className="field w-auto px-2 py-1.5">
              <option value="">Choose a subject</option>
              {plan.terms[0].subjects.map(s => <option key={s.id} value={s.id}>{s.code}</option>)}
            </select>
          </label>
        )}
        {wide && !failed && <p className="basis-full text-muted" aria-live="polite"><TraceSummary trace={trace} /></p>}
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

      <div className={`no-print mt-6 ${wide ? 'overflow-x-auto -mx-2 px-2 pb-2' : ''}`}>
        <ol ref={board} className={`relative ${wide ? 'grid gap-x-2.5' : 'space-y-8'}`}
          style={wide ? { minWidth: `${plan.terms.length * 7.4}rem`, gridTemplateColumns: `repeat(${Math.max(plan.terms.length, 6)}, minmax(0, 1fr))` } : undefined}>
          {trace && <Connections board={board} links={trace.links} />}
          {plan.terms.map(term => (
            <li key={term.index}>
              <h2 className="font-form text-2xl leading-none">{term.index === 1 ? 'Next term' : `Term ${term.index}`}</h2>
              <p className="mt-2 mb-2 text-sm text-muted">{plural(term.units, 'unit')}</p>
              <ul className={`grid gap-2 ${wide ? '' : 'grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]'}`}>
                {term.subjects.map(s => {
                  const to = moves.get(s.id)
                  const status = s.id === failed?.id ? 'failed' : statusOf(s.id) === 'locked' ? 'locked' : 'eligible'
                  return (
                    <li key={s.id} className={trace?.has(s.id) ? 'relative z-20' : ''}>
                      <SubjectTile subject={s} status={status} note={to && `${status === 'failed' ? 'Retake' : 'To'} term ${to}`} alert={Boolean(to)}
                        action={`${to ? `Moves to term ${to}. ` : ''}${STATUS[statusOf(s.id)].label}. See details`} onClick={() => openSubject(s.id)}
                        dim={failed ? !to : trace && !trace.has(s.id)} focus={trace?.id === s.id} {...events(s.id)} />
                    </li>
                  )
                })}
              </ul>
              {term.index === 1 && <button onClick={() => { setLoad(new Set(term.subjects.map(s => s.id))); go('next') }} className={`btn-main mt-3 ${wide ? 'w-full !px-2 [font-stretch:85%]' : ''}`}>Use as my load</button>}
            </li>
          ))}
        </ol>
      </div>

      {/* Paper gets a plain list: tiles would waste ink and split across pages. */}
      <ol className="hidden print:grid grid-cols-2 gap-x-10 gap-y-8 mt-6">
        {plan.terms.map(term => (
          <li key={term.index} className="print-keep">
            <h2 className="flex justify-between border-b border-ink pb-1"><strong>{term.index === 1 ? 'Next term' : `Term ${term.index}`}</strong><span>{plural(term.units, 'unit')}</span></h2>
            <ul>{term.subjects.map(s => <li key={s.id} className="flex justify-between gap-3 border-b border-line py-1"><span><strong>{s.code}</strong> {s.title}</span><span>{s.units}</span></li>)}</ul>
          </li>
        ))}
      </ol>
    </div>
  )
}
