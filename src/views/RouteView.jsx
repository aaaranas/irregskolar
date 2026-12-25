import { AnimatePresence, motion } from 'motion/react'
import { RouteStrip } from '../components/RouteStrip'
import { StopMark } from '../components/StopMark'
import { SubjectBoard } from '../components/SubjectBoard'
import { STATUS } from '../lib/status'
import { useCurriculum } from './CurriculumContext'

export function RouteView({ student, go }) {
  const { allSubjects, progress, ranked, waiting, statusOf, openSubject, changeStatus, plan, remainingUnits, doneUnits, totalUnits } = useCurriculum()
  const enrolled = allSubjects.filter(s => statusOf(s.id) === 'enrolled')
  const keys = ranked.filter(s => waiting(s.id) > 0).slice(0, 3)
  const finished = remainingUnits === 0
  const counts = { ...progress, eligible: ranked.length }
  const locked = allSubjects.filter(s => statusOf(s.id) === 'locked').length

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <h1 className="title">Kumusta, {student?.name?.split(' ')[0] || 'iskolar'}</h1>
          <p className="text-lg mt-2 max-w-[60ch]">
            {finished ? <>All {totalUnits} units done. This is your stop.</> : <>
              <strong>{remainingUnits} units</strong> to go. At 18 units a term, that's <strong>{plan.termsToFinish + (enrolled.length ? 1 : 0)} more term{plan.termsToFinish + (enrolled.length ? 1 : 0) !== 1 && 's'}</strong>
              {enrolled.length > 0 && ', counting this one'}.
            </>}
          </p>
        </div>
        <p className="tabular-nums"><span className="font-sign text-4xl leading-none">{Math.round((doneUnits / (totalUnits || 1)) * 100)}%</span> <span className="text-muted">{doneUnits} of {totalUnits} units</span></p>
      </header>

      <section aria-label="Your route">
        <RouteStrip onTerm={key => go('subjects', { term: key })} />
        <ul className="flex flex-wrap gap-x-5 gap-y-2 mt-4">
          {Object.entries(STATUS).map(([key, s]) => {
            const count = key === 'locked' ? locked : counts[key] || 0
            if (!count) return null
            return <li key={key} className="flex items-center gap-2"><StopMark status={key} size={18} /> {s.label} <strong className="tabular-nums">{count}</strong></li>
          })}
        </ul>
      </section>

      <div className="grid lg:grid-cols-[3fr_2fr] gap-x-10 gap-y-10 items-start">
        {keys.length > 0 && (
          <section>
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <h2 className="subtitle">Take these first</h2>
              <button className="link" onClick={() => go('available')}>All {ranked.length} available</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {keys.map((s, i) => (
                <div key={s.id} className={i === 0 ? 'sm:col-span-2' : ''}><SubjectBoard subject={s} waiting={waiting(s.id)} onOpen={openSubject} /></div>
              ))}
            </div>
          </section>
        )}
        <section>
          <h2 className="subtitle mb-4">Enrolled this term</h2>
          {enrolled.length === 0 ? (
            <p className="text-muted">Nothing marked yet. {ranked.length > 0 && <button className="link" onClick={() => go('available')}>Build this term's load</button>}</p>
          ) : (
            <ul className="border-t border-line">
              <AnimatePresence initial={false}>
                {enrolled.map(s => (
                  <motion.li key={s.id} layout exit={{ opacity: 0, x: 40 }} className="flex items-center gap-2 py-2.5 border-b border-line">
                    <button onClick={() => openSubject(s.id)} className="flex-1 min-w-0 text-left rounded hover:text-route">
                      <strong>{s.code}</strong> <span className="block text-muted truncate">{s.title}</span>
                    </button>
                    <button onClick={() => changeStatus(s.id, 'passed')} aria-label={`Mark ${s.code} passed`} className="btn-plain px-3 py-2">Passed</button>
                    <button onClick={() => changeStatus(s.id, 'failed')} aria-label={`Mark ${s.code} failed`} className="btn-plain px-3 py-2">Failed</button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
