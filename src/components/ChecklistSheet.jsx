import { AnimatePresence, motion } from 'motion/react'
import { Stamp } from './Stamp'
import { StatusMark } from './StatusMark'
import { isDone, termLabel } from '../lib/status'
import { useCurriculum } from '../views/CurriculumContext'

const YEARS = ['First year', 'Second year', 'Third year', 'Fourth year', 'Fifth year']
const semLabel = s => (s === 3 ? 'Midyear' : s === 1 ? '1st sem' : s === 2 ? '2nd sem' : 'Any term')

function Entry({ label, children, className = '' }) {
  return (
    <div className={`px-3 pt-1.5 border-l border-line first:border-l-0 min-w-0 ${className}`}>
      <span className="block text-sm text-print">{label}</span>
      <span className="block font-hand text-[1.75rem] leading-[1.9rem] text-pen truncate">{children || '\u00a0'}</span>
    </div>
  )
}

/** One subject on the sheet, marked the way you'd do it by hand. */
function Item({ subject, status, grade, delay, onOpen }) {
  const open = status === 'eligible'
  return (
    <li className="border-t border-line first:border-t-0">
      <button onClick={onOpen} title={subject.title} aria-label={`${subject.code}, open details`}
        className="group w-full flex items-center gap-1.5 px-1.5 h-9 text-left hover:bg-sunken">
        <StatusMark status={status} size={17} />
        <span className={`relative font-bold whitespace-nowrap [font-stretch:62%] ${subject.code.length > 12 ? 'tracking-tighter' : ''} ${status === 'locked' ? 'text-muted font-medium' : ''} ${open ? 'text-on-mark' : ''}`}>
          {open && <motion.span aria-hidden="true" className="absolute -inset-x-1.5 inset-y-0 bg-mark origin-left -skew-x-6"
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.32, delay, ease: 'easeOut' }} />}
          <span className="relative">{subject.code}</span>
          {status === 'enrolled' && (
            <svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute -left-2 -top-1 w-[calc(100%+1rem)] h-[calc(100%+0.5rem)] overflow-visible">
              <motion.path d="M62 4C30-1 3 8 3 21c0 13 24 17 50 16 27-1 45-7 44-19C96 6 70 2 40 6" fill="none" stroke="rgb(var(--pen))" strokeWidth="2" vectorEffect="non-scaling-stroke"
                strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay }} />
            </svg>
          )}
        </span>
        {grade && <span className={`ml-auto font-hand text-[1.4rem] leading-none ${status === 'failed' ? 'text-failed' : 'text-pen'}`}>{Number(grade) ? Number(grade).toFixed(2) : grade}</span>}
      </button>
    </li>
  )
}

/** The whole curriculum on one sheet: a column per term, marked up from the student's records. */
export function ChecklistSheet({ student, onTerm }) {
  const { terms, statusOf, records, openSubject, doneUnits, totalUnits, remainingUnits } = useCurriculum()
  const years = []
  for (const t of terms) {
    const last = years[years.length - 1]
    if (last?.year === t.year) last.span += 1
    else years.push({ year: t.year, span: 1 })
  }
  const columns = { gridTemplateColumns: `repeat(${terms.length}, minmax(0, 1fr))` }

  return (
    <div className="copies panel mr-2.5 mb-2.5 relative">
      <div className="grid grid-cols-2 md:grid-cols-[2fr_1.2fr_1fr_1.4fr] border-b-2 border-print">
        <Entry label="Name">{student?.name}</Entry>
        <Entry label="Student number">{student?.student_number}</Entry>
        <Entry label="Program" className="border-t md:border-t-0">{student?.programs?.code}</Entry>
        <Entry label="Units done" className="border-t md:border-t-0">{doneUnits} of {totalUnits}</Entry>
      </div>
      <div className="overflow-x-auto">
        <div style={{ minWidth: `${terms.length * 8.2}rem` }}>
          <div className="grid" style={columns}>
            {years.map((y, i) => (
              <p key={y.year ?? 'none'} style={{ gridColumn: `span ${y.span}` }} className={`font-form text-xl leading-none text-print px-2 pt-3 pb-1.5 ${i ? 'border-l-2 border-print' : ''}`}>{YEARS[y.year - 1] ?? 'Unscheduled'}</p>
            ))}
          </div>
          <div className="grid" style={columns}>
            {terms.map((t, i) => {
              const done = t.subjects.filter(s => isDone(statusOf(s.id))).length
              const cleared = done === t.subjects.length
              return (
                <section key={t.key} className={`flex flex-col ${i ? (terms[i - 1].year === t.year ? 'border-l border-line' : 'border-l-2 border-print') : ''}`}>
                  <h3 className="px-2 pb-1.5 text-muted border-b border-print/50">{semLabel(t.semester)}</h3>
                  <ul className="flex-1">
                    {t.subjects.map((s, j) => <Item key={s.id} subject={s} status={statusOf(s.id)} grade={records[s.id]?.grade} delay={0.15 + i * 0.07 + j * 0.03} onOpen={() => openSubject(s.id)} />)}
                  </ul>
                  <button onClick={() => onTerm(t.key)} aria-label={`${termLabel(t.year, t.semester)}: ${done} of ${t.subjects.length} done`}
                    className="h-14 px-2 text-left border-t border-line tabular-nums text-muted hover:bg-sunken hover:text-ink">
                    <AnimatePresence mode="wait" initial>
                      {cleared ? <Stamp key="cleared" delay={0.5 + i * 0.12} className="text-passed text-xl">Cleared</Stamp> : <span key="count">{done} of {t.subjects.length}</span>}
                    </AnimatePresence>
                  </button>
                </section>
              )
            })}
          </div>
        </div>
      </div>
      {remainingUnits === 0 && <div className="absolute inset-0 grid place-content-center pointer-events-none"><Stamp tilt={-12} delay={1.2} className="text-passed text-6xl sm:text-8xl border-[7px]">Tapos na!</Stamp></div>}
    </div>
  )
}
