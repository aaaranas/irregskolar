import { Dialog } from './Dialog'
import { Icon } from './Icon'
import { Stamp } from './Stamp'
import { StatusMark } from './StatusMark'
import { PICKABLE, STATUS, cssColor, isDone, termLabel } from '../lib/status'
import { POINT_GRADES, PASSING_MAX } from '../lib/grades'
import { useCurriculum } from '../views/CurriculumContext'

function LinkedSubjects({ title, empty, subjects, onOpen, statusOf }) {
  return (
    <section>
      <h3 className="font-bold mb-1">{title}</h3>
      {subjects.length === 0 ? <p className="text-muted">{empty}</p> : (
        <ul className="-mx-2">
          {subjects.map(s => (
            <li key={s.id}>
              <button onClick={() => onOpen(s.id)} className="w-full flex items-center gap-3 px-2 py-2 rounded text-left hover:bg-sunken">
                <StatusMark status={statusOf(s.id)} />
                <span className="min-w-0 truncate"><strong>{s.code}</strong> <span className="text-muted">{s.title}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Everything about one subject: status, grade, what it needs and what waits on it. */
export function SubjectSheet({ subjectId, onClose }) {
  const { byId, records, statusOf, needs, opens, waiting, changeStatus, openSubject } = useCurriculum()
  const subject = byId.get(subjectId)
  if (!subject) return null

  const record = records[subjectId]
  const status = record?.status ?? ''
  const grade = record?.grade ? Number(record.grade) : null
  const needed = needs(subjectId)
  const missing = needed.filter(s => !isDone(statusOf(s.id)))
  const waitCount = waiting(subjectId)

  const pickGrade = g => {
    if (g === grade) return changeStatus(subjectId, status)
    changeStatus(subjectId, g <= PASSING_MAX ? 'passed' : g === 4 ? 'incomplete' : 'failed', String(g))
  }

  return (
    <Dialog label={subject.code} onClose={onClose}>
      <div className="p-6 space-y-7">
        <header>
          <div className="flex items-start justify-between gap-4">
            <h2 className="font-form text-5xl leading-none text-print">{subject.code}</h2>
            <button onClick={onClose} aria-label="Close" className="-m-2 p-2 rounded text-muted hover:text-ink hover:bg-sunken"><Icon name="x" /></button>
          </div>
          <p className="text-lg leading-snug mt-3">{subject.title}</p>
          <p className="text-muted mt-1">{subject.units} units. Recommended in {termLabel(subject.year_level, subject.semester).toLowerCase()}.</p>
          {status && (
            <div className="mt-4 h-14 flex items-center" style={{ color: cssColor(status) }}>
              <Stamp key={`${status}${grade}`} tilt={-5} className="text-4xl border-4">{STATUS[status].label}{grade ? ` ${grade.toFixed(2)}` : ''}</Stamp>
            </div>
          )}
          {missing.length > 0 && !status && (
            <p className="mt-3 font-bold text-incomplete">Pass {missing.map(s => s.code).join(' and ')} first.</p>
          )}
        </header>

        <section>
          <h3 className="font-bold mb-2">Status</h3>
          <div className="grid grid-cols-2 gap-2">
            {PICKABLE.map(o => (
              <button key={o.value} aria-pressed={status === o.value} onClick={() => status !== o.value && changeStatus(subjectId, o.value)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded border text-left transition-colors ${status === o.value ? 'border-ink bg-sunken font-bold ring-1 ring-ink' : 'border-line hover:border-ink'}`}>
                <StatusMark status={o.value || 'locked'} /> {o.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="font-bold">Final grade</h3>
          <p className="text-muted mb-2">Saved grades can be loaded into the GWA calculator.</p>
          <div className="grid grid-cols-6 gap-1.5">
            {POINT_GRADES.map(g => (
              <button key={g} aria-pressed={grade === g} onClick={() => pickGrade(g)}
                className={`py-2 rounded border tabular-nums transition-colors ${grade === g ? 'bg-ink text-surface border-ink font-bold' : 'border-line hover:border-ink'}`}>
                {g.toFixed(2)}
              </button>
            ))}
          </div>
        </section>

        <LinkedSubjects title="Needs" empty="No prerequisites." subjects={needed} onOpen={openSubject} statusOf={statusOf} />
        <LinkedSubjects title={waitCount > 0 ? `Opens next (${waitCount} still waiting down the line)` : 'Opens next'}
          empty="Nothing waits on this subject." subjects={opens(subjectId)} onOpen={openSubject} statusOf={statusOf} />
      </div>
    </Dialog>
  )
}
