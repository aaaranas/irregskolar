import { useState } from 'react'
import { Dialog } from './Dialog'
import { StatusMark } from './StatusMark'
import { termShort } from '../lib/status'
import { useCurriculum } from '../views/CurriculumContext'

export function SubjectSearch({ onClose, onPick }) {
  const { allSubjects, statusOf } = useCurriculum()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const q = query.trim().toLowerCase()
  const squash = t => t.toLowerCase().replace(/\s+/g, '')
  const results = allSubjects.filter(s => !q || squash(s.code).includes(squash(q)) || s.title.toLowerCase().includes(q)).slice(0, 30)

  function onKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.max(0, Math.min(results.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)))
      setActive(next)
      document.getElementById(`found-${next}`)?.scrollIntoView({ block: 'nearest' })
    }
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); onPick(results[active].id) }
  }

  return (
    <Dialog label="Find a subject" side="center" onClose={onClose}>
      <div className="sticky top-0 bg-surface p-3 border-b border-line">
        <input data-autofocus role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant={results.length ? `found-${active}` : undefined}
          aria-label="Subject code or title" placeholder="Subject code or title" className="field text-lg" autoComplete="off"
          value={query} onChange={e => { setQuery(e.target.value); setActive(0) }} onKeyDown={onKeyDown} />
      </div>
      <ul id="found" role="listbox" aria-label="Subjects" className="p-2">
        {results.map((s, i) => (
          <li key={s.id} id={`found-${i}`} role="option" aria-selected={i === active} onClick={() => onPick(s.id)} onMouseMove={() => setActive(i)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded cursor-pointer ${i === active ? 'bg-sunken' : ''}`}>
            <StatusMark status={statusOf(s.id)} />
            <span className="flex-1 min-w-0 truncate"><strong>{s.code}</strong> <span className="text-muted">{s.title}</span></span>
            <span className="text-muted tabular-nums">{termShort(s.year_level, s.semester)}</span>
          </li>
        ))}
        {!results.length && <li className="p-4 text-muted">No subject matches "{query}".</li>}
      </ul>
    </Dialog>
  )
}
