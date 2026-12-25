import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { StopMark } from '../components/StopMark'
import { PICKABLE, isDone, termLabel, termShort } from '../lib/status'
import { useCurriculum } from './CurriculumContext'

const FILTERS = {
  all: ['All', () => true],
  left: ['Not done', s => !isDone(s)],
  done: ['Done', isDone],
  problem: ['Failed or INC', s => s === 'failed' || s === 'incomplete'],
}

export function SubjectsView({ focusTerm }) {
  const { terms, statusOf, records, openSubject, changeStatus, setMany } = useCurriculum()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (focusTerm) document.getElementById(`term-${focusTerm}`)?.scrollIntoView({ block: 'start' })
  }, [focusTerm])

  const q = query.trim().toLowerCase()
  const shown = terms.map(t => ({
    ...t, visible: t.subjects.filter(s => (!q || s.code.toLowerCase().includes(q) || s.title.toLowerCase().includes(q)) && FILTERS[filter][1](statusOf(s.id))),
  })).filter(t => t.visible.length)

  return (
    <div>
      <h1 className="title">Subjects</h1>
      <div className="flex flex-wrap items-center gap-3 mt-5 mb-8">
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter by code or title" aria-label="Filter subjects" className="field sm:w-72" />
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {Object.entries(FILTERS).map(([key, [label]]) => (
            <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}
              className={`px-3 py-2 rounded font-bold transition-colors ${filter === key ? 'bg-ink text-surface' : 'text-muted hover:text-ink hover:bg-sunken'}`}>{label}</button>
          ))}
        </div>
      </div>

      {!shown.length && <p className="text-muted">No subjects match. <button className="link" onClick={() => { setQuery(''); setFilter('all') }}>Show all</button></p>}

      {shown.map(t => {
        const label = termLabel(t.year, t.semester)
        const todo = t.subjects.filter(s => !isDone(statusOf(s.id)))
        const marked = t.subjects.filter(s => records[s.id])
        return (
          <section key={t.key} id={`term-${t.key}`} className="scroll-mt-24 grid md:grid-cols-[11rem_1fr] gap-x-8 pb-10">
            <div className="md:sticky md:top-24 self-start mb-3">
              <h2 aria-label={label} className="font-sign text-4xl leading-none">{termShort(t.year, t.semester)}</h2>
              <p className="text-muted mt-1">{label}<br className="hidden md:block" /><span className="md:hidden">, </span>{t.subjects.length - todo.length} of {t.subjects.length} done</p>
              <div className="flex gap-4 mt-2">
                {todo.length > 0 && <button onClick={() => setMany(todo.map(s => s.id), 'passed', label)} className="link">Pass all</button>}
                {marked.length > 0 && <button onClick={() => window.confirm(`Clear the status and grade of ${marked.length} subject(s) in ${label}?`) && setMany(marked.map(s => s.id), null, label)} className="link">Clear</button>}
              </div>
            </div>
            <ol className="relative">
              <span aria-hidden="true" className="absolute left-[9px] top-5 bottom-5 w-0.5 bg-line" />
              {t.visible.map(s => {
                const status = statusOf(s.id)
                const grade = records[s.id]?.grade
                return (
                  <motion.li layout="position" key={s.id} className="relative flex items-center gap-3 py-1.5">
                    <span className="bg-ground rounded-full"><StopMark status={status} /></span>
                    <button onClick={() => openSubject(s.id)} className="flex-1 min-w-0 text-left px-2 py-1.5 rounded hover:bg-sunken leading-snug">
                      <strong>{s.code}</strong> <span className="text-muted">{s.title}</span>
                    </button>
                    {grade && <strong className="tabular-nums">{Number(grade) ? Number(grade).toFixed(2) : grade}</strong>}
                    <span className="hidden sm:block w-8 text-right tabular-nums text-muted" title={`${s.units} units`}>{s.units}u</span>
                    <select value={records[s.id]?.status ?? ''} onChange={e => changeStatus(s.id, e.target.value)} aria-label={`Status of ${s.code}`} className="field w-[7.6rem] shrink-0 px-2 py-1.5">
                      {PICKABLE.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </motion.li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
