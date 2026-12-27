import { useEffect, useMemo, useRef, useState } from 'react'
import { Connections } from '../components/Connections'
import { StatusMark } from '../components/StatusMark'
import { SubjectTile } from '../components/SubjectTile'
import { getChain } from '../lib/eligibility'
import { PICKABLE, STATUS, isDone, termLabel } from '../lib/status'
import { useBackup } from '../hooks/useBackup'
import { useCurriculum } from './CurriculumContext'

const YEARS = ['First year', 'Second year', 'Third year', 'Fourth year', 'Fifth year']
const semLabel = s => (s === 3 ? 'Midyear' : s === 1 ? '1st sem' : s === 2 ? '2nd sem' : 'Any term')
const PENS = PICKABLE.filter(p => p.value)

/** Wide screens fit one column per term, with lines between subjects. Narrower ones stack the terms. */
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
      className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-1.5 sm:px-3 h-10 rounded border-2 text-sm sm:text-base whitespace-nowrap ${pen === value ? 'border-ink font-bold' : 'border-transparent hover:bg-band'}`}>
      {mark && <StatusMark status={mark} size={18} />} {label}
    </button>
  )
  return (
    <div role="group" aria-label="What tapping a subject does" className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center gap-1">
      <span className="hidden sm:inline mr-2">Tap a subject to</span>
      {option('details', 'See details')}
      <span className="hidden sm:inline mx-2 text-muted">or mark it</span>
      {PENS.map(p => option(p.value, p.label, p.value))}
    </div>
  )
}

/** The subjects a traced subject needs and opens, however many steps away, and the links between them. */
function useTrace(id, prerequisites, byId) {
  return useMemo(() => {
    if (!byId.has(id)) return null
    const before = getChain(id, prerequisites, 'before'), after = getChain(id, prerequisites, 'after')
    const links = []
    for (const { required_subject_id: from, subject_id: to } of prerequisites) {
      const inside = side => (side.has(from) || from === id) && (side.has(to) || to === id)
      if (inside(before) || inside(after)) links.push({ from, to, direct: from === id || to === id })
    }
    return { id, before, after, links, has: other => other === id || before.has(other) || after.has(other) }
  }, [id, prerequisites, byId])
}

export function ChecklistView({ go, pinned, setPinned }) {
  const { terms, allSubjects, prerequisites, byId, statusOf, records, openSubject, mark, ranked, remainingUnits, totalUnits, termsLeft } = useCurriculum()
  const wide = useWide()
  const backup = useBackup()
  const board = useRef(null)
  const hoverTimer = useRef(0)
  const [hovered, setHovered] = useState(null)
  const fresh = Object.keys(records).length === 0
  // A student with nothing marked is here to mark things, so hand them the pen.
  const [pen, setPen] = useState(fresh ? 'passed' : 'details')
  const enrolledNow = Object.values(records).some(r => r.status === 'enrolled')
  const finished = remainingUnits === 0
  const trace = useTrace(hovered ?? pinned, prerequisites, byId)

  useEffect(() => {
    if (pinned) board.current.querySelector(`[data-tile="${CSS.escape(pinned)}"]`)?.scrollIntoView({ block: 'center' })
  }, [pinned])
  useEffect(() => () => clearTimeout(hoverTimer.current), [])

  // Tracing is for looking around; while marking, it would only get in the way.
  const look = (id, wait = 0) => {
    clearTimeout(hoverTimer.current)
    if (wide && pen === 'details') hoverTimer.current = setTimeout(() => setHovered(id), wait)
  }
  const choosePen = next => { setPen(next); setHovered(null); setPinned(null) }

  const tap = s => {
    if (pen === 'details') return openSubject(s.id)
    mark([s.id], records[s.id]?.status === pen ? '' : pen)
  }
  const action = s => pen === 'details' ? `${STATUS[statusOf(s.id)].label}. See details`
    : records[s.id]?.status === pen ? `Erase ${STATUS[pen].label.toLowerCase()}` : `Mark ${STATUS[pen].label.toLowerCase()}`
  const tile = s => (
    <li key={s.id} className={trace?.has(s.id) ? 'relative z-20' : ''}>
      <SubjectTile subject={s} status={statusOf(s.id)} grade={records[s.id]?.grade} action={action(s)}
        dim={trace && !trace.has(s.id)} focus={trace?.id === s.id} onClick={() => tap(s)}
        onPointerEnter={e => e.pointerType === 'mouse' && look(s.id, 120)} onPointerLeave={() => look(null, 80)}
        onFocus={e => e.target.matches(':focus-visible') && look(s.id)} onBlur={() => look(null)} />
    </li>
  )

  // "Pass all" is for terms already behind the student: ones they've started marking, plus the next untouched one.
  const firstUntouched = terms.find(t => t.subjects.every(s => !records[s.id]))
  const termState = t => {
    const todo = t.subjects.filter(s => !isDone(statusOf(s.id)))
    const passable = todo.filter(s => !['failed', 'incomplete'].includes(records[s.id]?.status))
    if (todo.length === 0) return <strong>All done</strong>
    if (passable.length > 0 && (t === firstUntouched || t.subjects.some(s => records[s.id]))) {
      return <button onClick={() => mark(passable.map(s => s.id), 'passed', termLabel(t.year, t.semester))} aria-label={`Mark all of ${termLabel(t.year, t.semester)} passed`} className="font-bold underline underline-offset-4 whitespace-nowrap">Pass all</button>
    }
    return <span className="tabular-nums text-muted">{t.subjects.length - todo.length}/{t.subjects.length}</span>
  }

  const years = []
  for (const t of terms) {
    const last = years[years.length - 1]
    if (last?.year === t.year) last.terms.push(t)
    else years.push({ year: t.year, terms: [t] })
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="title">{fresh ? "Tap every subject you've passed" : finished ? `All ${totalUnits} units done` : `${remainingUnits} units left, about ${termsLeft} term${termsLeft === 1 ? '' : 's'}`}</h1>
          <p className="mt-2 max-w-[62ch]">
            {fresh ? <>Finished a whole term? Use Pass all. Subjects you can take next get an outline as you go.</>
              : finished ? <>Every subject is passed or credited. Congratulations!</>
              : <><span className="border-2 border-ink rounded-tile px-1 font-bold">Outlined</span> subjects are open to you now. There {ranked.length === 1 ? 'is 1' : `are ${ranked.length}`}.{enrolledNow && ' The estimate counts this term.'}</>}
          </p>
        </div>
        {!finished && !fresh && <button onClick={() => go('next')} className="btn-main">Pick next term's subjects</button>}
      </div>

      <div className="sticky top-14 lg:top-16 z-30 bg-ground border-y border-ink py-2 mt-5">
        <PenPicker pen={pen} setPen={choosePen} />
        {(trace || (wide && pen === 'details')) && (
          <p className="mt-1.5 text-muted" aria-live="polite">
            {trace ? <><strong className="text-ink">{byId.get(trace.id).code}</strong> needs {trace.before.size} and opens {trace.after.size}, counting every step.</>
              : 'Hover over a subject to see what it needs and what it opens.'}
            {pinned && !hovered && <button onClick={() => setPinned(null)} className="link ml-3">Show everything</button>}
          </p>
        )}
      </div>

      <div className={wide ? 'overflow-x-auto -mx-2 px-2 pb-2' : ''}>
        <div ref={board} className={`relative mt-5 ${wide ? 'grid gap-x-5' : 'space-y-9'}`}
          style={wide ? { minWidth: `${terms.length * 7.4}rem`, gridTemplateColumns: years.map(y => `minmax(0, ${y.terms.length}fr)`).join(' ') } : undefined}>
          {trace && wide && <Connections board={board} links={trace.links} />}
          {years.map(y => (
            <section key={y.year ?? 'none'} aria-label={YEARS[y.year - 1] ?? 'Unscheduled'}>
              <h2 className="font-form text-2xl leading-none">{YEARS[y.year - 1] ?? 'Unscheduled'}</h2>
              <div className={wide ? 'grid gap-x-2.5' : 'space-y-5'} style={wide ? { gridTemplateColumns: `repeat(${y.terms.length}, minmax(0, 1fr))` } : undefined}>
                {y.terms.map(t => (
                  <section key={t.key} aria-label={termLabel(t.year, t.semester)}>
                    <h3 className="flex items-baseline justify-between gap-2 mt-2 mb-2 text-sm"><span>{semLabel(t.semester)}</span>{termState(t)}</h3>
                    <ul className={`grid gap-2 ${wide ? '' : 'grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]'}`}>{t.subjects.map(tile)}</ul>
                  </section>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <p className="mt-6 text-muted">{allSubjects.length} subjects, {totalUnits} units in all.{!fresh && <> Saved in this browser only. <button className="link" onClick={backup.save}>Save a backup</button> to keep a copy or move to another device.</>}</p>
    </div>
  )
}
