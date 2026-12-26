import { useState } from 'react'
import { POINT_GRADES } from '../lib/grades'
import { useCurriculum } from './CurriculumContext'

const sum = subjects => subjects.reduce((total, s) => total + (s.units || 0), 0)

/** Subjects the student is taking now, to be closed out with a grade when the term ends. */
function CurrentTerm({ subjects }) {
  const { openSubject, setGrade, mark } = useCurriculum()
  return (
    <section className="mb-12">
      <h2 className="subtitle">You're taking {sum(subjects)} units now</h2>
      <p className="text-muted mb-3">When grades come out, enter them here.</p>
      <ul className="border-t border-print">
        {subjects.map(s => (
          <li key={s.id} className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-1 py-2 border-b border-line">
            <button onClick={() => openSubject(s.id)} className="basis-full sm:basis-0 sm:flex-1 text-left py-1 hover:text-pen"><strong className="mr-2">{s.code}</strong><span className="text-muted">{s.title}</span></button>
            <select value="" onChange={e => setGrade(s.id, Number(e.target.value))} aria-label={`Final grade for ${s.code}`} className="field w-36 py-1.5">
              <option value="">Final grade…</option>
              {POINT_GRADES.map(g => <option key={g} value={g}>{g.toFixed(2)}</option>)}
            </select>
            <button onClick={() => mark([s.id], 'passed')} aria-label={`Mark ${s.code} passed`} className="link">Just mark passed</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function NextTermView({ load, setLoad, go }) {
  const { allSubjects, statusOf, ranked, waiting, openSubject, mark, cap, setCap } = useCurriculum()
  const [saving, setSaving] = useState(false)
  const current = allSubjects.filter(s => statusOf(s.id) === 'enrolled')
  const chosen = ranked.filter(s => load.has(s.id))
  const units = sum(chosen)
  const most = Math.max(1, ...ranked.map(s => waiting(s.id)))

  const toggle = id => { const next = new Set(load); next.has(id) ? next.delete(id) : next.add(id); setLoad(next) }
  function fill() {
    const next = new Set(chosen.map(s => s.id))
    let total = units
    for (const s of ranked) if (!next.has(s.id) && total + (s.units || 0) <= (Number(cap) || 18)) { next.add(s.id); total += s.units || 0 }
    setLoad(next)
  }
  async function save() {
    setSaving(true)
    if (await mark(chosen.map(s => s.id), 'enrolled', `${units} units`)) setLoad(new Set())
    setSaving(false)
  }

  return (
    <div>
      {current.length > 0 && <CurrentTerm subjects={current} />}
      <h1 className="title">Pick your next subjects</h1>
      {ranked.length === 0 ? (
        <p className="mt-3 max-w-[55ch]">Nothing is open yet. <button className="link" onClick={() => go('checklist')}>Mark what you've passed</button> and the subjects that opens will show up here.</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_20rem] gap-x-12 mt-2 items-start">
          <div>
            <p className="max-w-[62ch]">You have the prerequisites for all of these. The ones at the top hold up the most subjects, so take them first.</p>
            <ul className="mt-5 border-t border-print">
              {ranked.map(s => {
                const n = waiting(s.id)
                const on = load.has(s.id)
                return (
                  <li key={s.id} className={`flex items-center gap-3 border-b border-line ${on ? 'bg-mark/25' : ''}`}>
                    <label className="flex flex-1 min-w-0 items-center gap-3 pl-2 py-2.5 cursor-pointer">
                      <input type="checkbox" checked={on} onChange={() => toggle(s.id)} className="w-5 h-5 shrink-0 accent-[rgb(var(--pen))]" />
                      <span className="flex-1 min-w-0"><strong className="mr-2 whitespace-nowrap">{s.code}</strong><span className="text-muted">{s.title}</span>
                        {n > 0 && <span className="sm:hidden block text-sm">Holds up {n}</span>}</span>
                    </label>
                    <span className="hidden sm:flex w-40 items-center gap-2" title={n ? `${n} later subjects need this one` : undefined}>
                      {n > 0 && <><span className="h-2 bg-print shrink-0" style={{ width: `${(n / most) * 3.5}rem` }} /><span className="text-sm whitespace-nowrap">holds up {n}</span></>}
                    </span>
                    <span className="shrink-0 text-right sm:w-14 tabular-nums whitespace-nowrap">{s.units} unit{s.units !== 1 && 's'}</span>
                    <button onClick={() => openSubject(s.id)} aria-label={`Details for ${s.code}`} className="link px-2 py-2.5">Details</button>
                  </li>
                )
              })}
            </ul>
          </div>

          <aside aria-label="Your load" data-load-bar className="sticky bottom-16 lg:bottom-auto lg:top-24 z-20 -mx-4 sm:mx-0 bg-band border-t lg:border-t-0 border-print px-4 py-3 lg:p-5 mt-6 lg:mt-0">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="subtitle">Your load</h2>
              <p className={`tabular-nums ${units > cap ? 'text-failed font-bold' : ''}`} aria-live="polite">{units} of {cap} units</p>
            </div>
            <div className="hidden lg:block">
              {chosen.length === 0 ? <p className="mt-2 text-muted">Tick subjects to add them.</p> : (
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
              <button onClick={save} disabled={!chosen.length || saving} className="btn-main flex-1">{saving ? 'Saving…' : 'Mark as enrolled'}</button>
              <button onClick={fill} disabled={units >= cap} className="btn-plain bg-surface flex-1">Fill it for me</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
