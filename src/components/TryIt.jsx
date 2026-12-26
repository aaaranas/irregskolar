import { useMemo, useState } from 'react'
import { SubjectRow } from './SubjectRow'
import { getEligibleSubjects } from '../lib/eligibility'

const SAMPLE = [
  ['CMSC 11', 'Introduction to Computer Science'], ['CMSC 56', 'Discrete Structures 1'], ['MATH 53', 'Elementary Analysis I'], ['STAT 123', 'Probability and Statistics'],
  ['CMSC 21', 'Fundamentals of Programming', 'CMSC 11'], ['CMSC 57', 'Discrete Structures 2', 'CMSC 56'], ['MATH 54', 'Elementary Analysis II', 'MATH 53'], ['CMSC 130', 'Logic Design', 'CMSC 11'],
  ['CMSC 123', 'Data Structures', 'CMSC 21', 'CMSC 57'], ['CMSC 141', 'Theory of Computation', 'CMSC 57'], ['MATH 55', 'Elementary Analysis III', 'MATH 54'], ['CMSC 127', 'Database Systems', 'CMSC 123'],
].map(([code, title, ...needs]) => ({ id: code, code, title, needs }))
const PREREQS = SAMPLE.flatMap(s => s.needs.map(n => ({ subject_id: s.id, required_subject_id: n })))

/** A working piece of the checklist on the sign-in page, using the same rules as the app. */
export function TryIt() {
  const [passed, setPassed] = useState(() => ['CMSC 11', 'MATH 53'])
  const open = useMemo(
    () => new Set(getEligibleSubjects(SAMPLE, PREREQS, passed.map(id => ({ subject_id: id, status: 'passed' }))).map(s => s.id)), [passed])
  const statusOf = id => (passed.includes(id) ? 'passed' : open.has(id) ? 'eligible' : 'locked')

  function tap(s) {
    if (passed.includes(s.id)) {
      // Un-passing a subject also un-passes whatever needed it.
      const gone = new Set([s.id])
      for (const x of SAMPLE) if (x.needs.some(n => gone.has(n))) gone.add(x.id)
      setPassed(p => p.filter(id => !gone.has(id)))
    } else if (open.has(s.id)) setPassed(p => [...p, s.id])
  }

  return (
    <section>
      <h2 className="title">Tap what you've passed</h2>
      <p className="mt-2 max-w-[56ch]">IrregSkolar <span className="bg-mark text-on-mark px-1">highlights</span> what you can take next, then plans the terms you have left. Try it on a few BSCS subjects.</p>
      <div className="mt-6 border-t border-print grid sm:grid-cols-2 xl:grid-cols-3">
        {[0, 4, 8].map(start => (
          <ul key={start} className={start === 8 ? 'sm:col-span-2 xl:col-span-1 sm:grid sm:grid-cols-2 xl:block' : ''}>
            {SAMPLE.slice(start, start + 4).map(s => (
              <li key={s.id} className="border-b border-line">
                <SubjectRow subject={s} status={statusOf(s.id)} onClick={() => tap(s)}
                  action={passed.includes(s.id) ? 'Passed. Tap to erase' : open.has(s.id) ? 'Available. Tap to mark passed' : `Not open yet, needs ${s.needs.join(' and ')}`} />
              </li>
            ))}
          </ul>
        ))}
      </div>
      <p className="mt-4" aria-live="polite">{passed.length} passed, <strong>{open.size} open to you</strong>.</p>
    </section>
  )
}
