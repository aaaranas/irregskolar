import { POINT_GRADES } from '../lib/grades'
import { Check, Info } from 'lucide-react'
import { SubjectTile } from '../components/SubjectTile'
import { useCurriculum } from './CurriculumContext'

const TILES = 'grid gap-2 grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]'
const sum = subjects => subjects.reduce((total, s) => total + (s.units || 0), 0)

/** Subjects the student is taking now, to be closed out with a grade when the term ends. */
function CurrentTerm({ subjects }) {
  const { openSubject, setGrade, mark } = useCurriculum()
  return (
    <section className="mb-12">
      <h2 className="subtitle">You're taking {sum(subjects)} units now</h2>
      <p className="text-muted mb-3">When grades come out, enter them here.</p>
      <ul className={TILES}>
        {subjects.map(s => (
          <li key={s.id}>
            <SubjectTile subject={s} status="enrolled" note={`${s.units} unit${s.units === 1 ? '' : 's'}`} action="Enrolled. See details" onClick={() => openSubject(s.id)} />
            <select value="" onChange={e => (e.target.value === 'passed' ? mark([s.id], 'passed') : setGrade(s.id, Number(e.target.value)))} aria-label={`Final grade for ${s.code}`} className="field mt-1.5 px-2 py-1.5">
              <option value="">Final grade…</option>
              {POINT_GRADES.map(g => <option key={g} value={g}>{g.toFixed(2)}</option>)}
              <option value="passed">Passed, no grade yet</option>
            </select>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function NextTermView({ load, setLoad, go }) {
  const { allSubjects, statusOf, ranked, waiting, openSubject, mark, cap, setCap } = useCurriculum()
  const current = allSubjects.filter(s => statusOf(s.id) === 'enrolled')
  const chosen = ranked.filter(s => load.has(s.id))
  const units = sum(chosen)

  const toggle = id => { const next = new Set(load); next.has(id) ? next.delete(id) : next.add(id); setLoad(next) }
  function fill() {
    const next = new Set(chosen.map(s => s.id))
    let total = units
    for (const s of ranked) if (!next.has(s.id) && total + (s.units || 0) <= (Number(cap) || 18)) { next.add(s.id); total += s.units || 0 }
    setLoad(next)
  }
  function save() {
    mark(chosen.map(s => s.id), 'enrolled', `${units} units`)
    setLoad(new Set())
  }

  const tile = s => {
    const on = load.has(s.id)
    return (
      <li key={s.id} className="relative">
        <SubjectTile subject={s} status={on ? 'enrolled' : 'eligible'} aria-pressed={on} onClick={() => toggle(s.id)}
          action={`${s.units} units${waiting(s.id) ? `, opens ${waiting(s.id)}` : ''}. ${on ? 'In your load' : 'Add to your load'}`}
          note={on ? <Check aria-hidden="true" className="h-4 w-4" strokeWidth={3} /> : undefined} aside={waiting(s.id) ? `Opens ${waiting(s.id)}` : undefined} className="[&>span:nth-child(-n+2)]:pr-5" />
        <button onClick={() => openSubject(s.id)} aria-label={`Details for ${s.code}`} className="absolute right-0 top-0 grid h-9 w-9 place-items-center text-muted hover:text-ink"><Info aria-hidden="true" className="h-4 w-4" /></button>
      </li>
    )
  }
  const first = ranked.filter(s => waiting(s.id) > 0), anytime = ranked.filter(s => !waiting(s.id))

  return (
    <div>
      {current.length > 0 && <CurrentTerm subjects={current} />}
      <h1 className="title">Pick your next subjects</h1>
      {ranked.length === 0 ? (
        <p className="mt-3 max-w-[55ch]">Nothing is open yet. <button className="link" onClick={() => go('checklist')}>Mark what you've passed</button> and the subjects that opens will show up here.</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_20rem] gap-x-12 mt-2 items-start">
          <div>
            <p className="max-w-[62ch]">You have the prerequisites for all of these. Tap one to add it to your load.</p>
            {first.length > 0 && <>
              <h2 className="subtitle mt-6">Take these first</h2>
              <p className="text-muted mb-3">Other subjects wait on them, so leaving one out can cost you a term.</p>
              <ul className={TILES}>{first.map(tile)}</ul>
            </>}
            {anytime.length > 0 && <>
              <h2 className="subtitle mt-8">Take these any time</h2>
              <p className="text-muted mb-3">Nothing waits on them, so use them to fill your units.</p>
              <ul className={TILES}>{anytime.map(tile)}</ul>
            </>}
          </div>

          <aside aria-label="Your load" data-load-bar className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-auto lg:top-24 z-20 -mx-4 sm:mx-0 bg-band border-t lg:border-t-0 border-ink px-4 py-3 lg:p-5 mt-6 lg:mt-0">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="subtitle">Your load</h2>
              <p className={`tabular-nums ${units > cap ? 'text-failed font-bold' : ''}`} aria-live="polite">{units} of {cap} units</p>
            </div>
            <div className="hidden lg:block">
              {chosen.length === 0 ? <p className="mt-2 text-muted">Tap subjects to add them.</p> : (
                <ul className="mt-2">
                  {chosen.map(s => (
                    <li key={s.id} className="flex items-center gap-2 border-b border-line py-1.5">
                      <strong className="flex-1">{s.code}</strong><span className="tabular-nums">{s.units}</span>
                      <button onClick={() => toggle(s.id)} aria-label={`Remove ${s.code}`} className="link text-sm px-1">Remove</button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="flex items-center justify-between gap-3 mt-4">Unit limit
                <input type="number" min="3" max="30" value={cap} onChange={e => setCap(e.target.value)} className="field w-20 px-2 py-1.5" />
              </label>
            </div>
            <div className="flex lg:flex-col gap-2 mt-2 lg:mt-4">
              <button onClick={save} disabled={!chosen.length} className="btn-main flex-1">Mark as enrolled</button>
              <button onClick={fill} disabled={units >= cap} className="btn-plain bg-surface flex-1">Fill it for me</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
