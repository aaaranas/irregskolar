import { useEffect, useState } from 'react'
import { StatusMark } from '../components/StatusMark'
import { SubjectRow } from '../components/SubjectRow'
import { PICKABLE, STATUS, isDone, termLabel } from '../lib/status'
import { useBackup } from '../hooks/useBackup'
import { useCurriculum } from './CurriculumContext'

const YEARS = ['First year', 'Second year', 'Third year', 'Fourth year', 'Fifth year']
const semLabel = s => (s === 3 ? 'Midyear' : s === 1 ? '1st sem' : s === 2 ? '2nd sem' : 'Any term')
const PENS = PICKABLE.filter(p => p.value)

/** Wide screens fit one column per term; anything narrower gets a list per term. */
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1280px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1280px)')
    const update = () => setWide(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return wide
}

function PenPicker({ pen, setPen }) {
  const option = (value, label, mark) => (
    <button key={value} aria-label={mark ? `Mark ${label.toLowerCase()}` : undefined} aria-pressed={pen === value} onClick={() => setPen(value)}
      className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-1.5 sm:px-3 h-10 rounded text-sm sm:text-base whitespace-nowrap ${pen === value ? 'bg-ink text-surface font-bold' : 'hover:bg-band'}`}>
      {mark && <StatusMark status={mark} size={17} />} {label}
    </button>
  )
  return (
    <div role="group" aria-label="What tapping a subject does" className="sticky top-14 lg:top-16 z-20 bg-ground border-y border-print py-2 mt-5 grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center gap-1">
      <span className="hidden sm:inline mr-2">Tap a subject to</span>
      {option('details', 'See details')}
      <span className="hidden sm:inline mx-2 text-muted">or mark it</span>
      {PENS.map(p => option(p.value, p.label, p.value))}
    </div>
  )
}

export function ChecklistView({ go }) {
  const { terms, allSubjects, statusOf, records, openSubject, mark, ranked, remainingUnits, totalUnits, termsLeft } = useCurriculum()
  const wide = useWide()
  const backup = useBackup()
  const fresh = Object.keys(records).length === 0
  // A student with nothing marked is here to mark things, so hand them the pen.
  const [pen, setPen] = useState(fresh ? 'passed' : 'details')
  const enrolledNow = Object.values(records).some(r => r.status === 'enrolled')
  const finished = remainingUnits === 0

  const tap = s => {
    if (pen === 'details') return openSubject(s.id)
    mark([s.id], records[s.id]?.status === pen ? '' : pen)
  }
  const action = s => pen === 'details' ? `${STATUS[statusOf(s.id)].label}. See details`
    : records[s.id]?.status === pen ? `Erase ${STATUS[pen].label.toLowerCase()}` : `Mark ${STATUS[pen].label.toLowerCase()}`
  const row = (s, compact) => <SubjectRow subject={s} status={statusOf(s.id)} grade={records[s.id]?.grade} onClick={() => tap(s)} action={action(s)} compact={compact} />

  // "Pass all" is for terms already behind the student: ones they've started marking, plus the next untouched one.
  const firstUntouched = terms.find(t => t.subjects.every(s => !records[s.id]))
  const termFoot = t => {
    const todo = t.subjects.filter(s => !isDone(statusOf(s.id)))
    const passable = todo.filter(s => !['failed', 'incomplete'].includes(records[s.id]?.status))
    const offer = passable.length > 0 && (t === firstUntouched || t.subjects.some(s => records[s.id]))
    return todo.length === 0 ? <strong className="text-passed">All done</strong> : <>
      <span className="tabular-nums text-muted">{t.subjects.length - todo.length} of {t.subjects.length}</span>
      {offer && <button onClick={() => mark(passable.map(s => s.id), 'passed', termLabel(t.year, t.semester))} aria-label={`Mark all of ${termLabel(t.year, t.semester)} passed`} className="text-pen underline underline-offset-4 hover:text-ink">Pass all</button>}
    </>
  }

  const years = []
  for (const t of terms) {
    const last = years[years.length - 1]
    if (last?.year === t.year) last.terms.push(t)
    else years.push({ year: t.year, terms: [t] })
  }
  const columns = { gridTemplateColumns: `repeat(${terms.length}, minmax(0, 1fr))` }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="title">{fresh ? "Tap every subject you've passed" : finished ? `All ${totalUnits} units done` : `${remainingUnits} units left, about ${termsLeft} term${termsLeft === 1 ? '' : 's'}`}</h1>
          <p className="mt-2 max-w-[62ch]">
            {fresh ? <>Finished a whole term? Use Pass all. The subjects you can take next get highlighted as you go.</>
              : finished ? <>Every subject is passed or credited. Congratulations!</>
              : <><span className="bg-mark text-on-mark px-1">Highlighted</span> subjects are open to you now. There {ranked.length === 1 ? 'is 1' : `are ${ranked.length}`}.{enrolledNow && ' The estimate counts this term.'}</>}
          </p>
        </div>
        {!finished && !fresh && <button onClick={() => go('next')} className="btn-main">Pick next term's subjects</button>}
      </div>

      <PenPicker pen={pen} setPen={setPen} />

      {wide ? (
        <div className="overflow-x-auto">
          <div style={{ minWidth: `${terms.length * 8.2}rem` }}>
            <div className="grid bg-band" style={columns}>
              {years.map((y, i) => <h2 key={y.year ?? 'none'} style={{ gridColumn: `span ${y.terms.length}` }} className={`font-form text-xl leading-none px-2 pt-2.5 pb-2 ${i ? 'border-l border-print' : ''}`}>{YEARS[y.year - 1] ?? 'Unscheduled'}</h2>)}
            </div>
            <div className="grid border-b border-print" style={columns}>
              {terms.map((t, i) => (
                <section key={t.key} aria-label={termLabel(t.year, t.semester)} className={`flex flex-col ${i ? (terms[i - 1].year === t.year ? 'border-l border-line' : 'border-l border-print') : ''}`}>
                  <h3 className="px-2 py-1.5 bg-band/50 border-b border-print">{semLabel(t.semester)}</h3>
                  <ul className="flex-1">{t.subjects.map(s => <li key={s.id} className="border-b border-line">{row(s, true)}</li>)}</ul>
                  <p className="px-2 h-11 flex items-center justify-between gap-2">{termFoot(t)}</p>
                </section>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="md:columns-2 gap-8 mt-4">
          {terms.map(t => (
            <section key={t.key} className="break-inside-avoid mb-7">
              <div className="flex items-baseline justify-between gap-3 bg-band px-3 py-2 border-b border-print">
                <h2 className="font-form text-xl leading-none">{termLabel(t.year, t.semester)}</h2>
                <p className="flex gap-4">{termFoot(t)}</p>
              </div>
              <ul>{t.subjects.map(s => <li key={s.id} className="border-b border-line">{row(s, false)}</li>)}</ul>
            </section>
          ))}
        </div>
      )}
      <p className="mt-4 text-muted">{allSubjects.length} subjects, {totalUnits} units in all. <button className="link" onClick={() => go('map')}>See how they connect</button></p>
      {!fresh && <p className="mt-1 text-muted">Saved in this browser only. <button className="link" onClick={backup.save}>Save a backup</button> to keep a copy or move to another device.</p>}
    </div>
  )
}
