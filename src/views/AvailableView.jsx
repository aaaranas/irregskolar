import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ClassCard } from '../components/ClassCard'
import { useCurriculum } from './CurriculumContext'

const LOAD = 18

export function AvailableView() {
  const { ranked, waiting, openSubject, enrollMany } = useCurriculum()
  const [picked, setPicked] = useState(() => new Set())
  const [saving, setSaving] = useState(false)

  const chosen = ranked.filter(s => picked.has(s.id))
  const units = chosen.reduce((sum, s) => sum + (s.units || 0), 0)
  const boards = ranked.filter(s => waiting(s.id) > 0)
  const rest = ranked.filter(s => waiting(s.id) === 0)

  const toggle = id => setPicked(p => { const next = new Set(p); next.has(id) ? next.delete(id) : next.add(id); return next })

  function fill() {
    const next = new Set(chosen.map(s => s.id))
    let total = units
    for (const s of ranked) {
      if (!next.has(s.id) && total + (s.units || 0) <= LOAD) { next.add(s.id); total += s.units || 0 }
    }
    setPicked(next)
  }

  async function enroll() {
    setSaving(true)
    const ok = await enrollMany(chosen.map(s => s.id))
    setSaving(false)
    if (ok) setPicked(new Set())
  }

  if (!ranked.length) {
    return <><h1 className="title">Available</h1><p className="mt-3 text-lg text-muted max-w-[55ch]">Nothing is open right now. Mark the subjects you've passed and whatever they open will appear here.</p></>
  }

  return (
    <div className="space-y-10 pb-24">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">Available</h1>
          <p className="text-lg mt-2">You have the prerequisites for {ranked.length} subject{ranked.length !== 1 && 's'}.</p>
        </div>
        <button onClick={fill} className="btn-plain">Fill to {LOAD} units for me</button>
      </header>

      {boards.length > 0 && (
        <section>
          <h2 className="subtitle">Others are waiting on these</h2>
          <p className="text-muted mb-4">Leaving one out holds up everything after it.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <AnimatePresence>
              {boards.map(s => <ClassCard key={s.id} subject={s} waiting={waiting(s.id)} selected={picked.has(s.id)} onToggle={toggle} onOpen={openSubject} />)}
            </AnimatePresence>
          </div>
        </section>
      )}

      {rest.length > 0 && (
        <section>
          <h2 className="subtitle">Take these any time</h2>
          <p className="text-muted mb-4">Nothing waits on them, so they work well as fillers.</p>
          <ul className="panel divide-y divide-line">
            {rest.map(s => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                <input id={`pick-${s.id}`} type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} className="w-5 h-5 accent-[rgb(var(--pen))]" />
                <label htmlFor={`pick-${s.id}`} className="flex-1 min-w-0 cursor-pointer py-1"><strong>{s.code}</strong> <span className="text-muted">{s.title}</span></label>
                <span className="tabular-nums text-muted whitespace-nowrap">{s.units} units</span>
                <button onClick={() => openSubject(s.id)} aria-label={`Details for ${s.code}`} className="link">Details</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AnimatePresence>
        {chosen.length > 0 && (
          <motion.div initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }}
            className="fixed z-30 inset-x-0 bottom-[4.2rem] lg:bottom-0 bg-mark text-on-mark perforated pt-1">
            <div className="max-w-page mx-auto px-4 sm:px-8 py-3 flex items-center gap-x-6 gap-y-2">
              <p className="flex-1 min-w-0">
                <strong className="tabular-nums">{units} units</strong>{units > LOAD && `, over the usual ${LOAD}`}
                <span className="hidden sm:block truncate opacity-80">{chosen.map(s => s.code).join(', ')}</span>
              </p>
              <button onClick={() => setPicked(new Set())} className="font-bold underline underline-offset-4">Clear</button>
              <button onClick={enroll} disabled={saving} className="btn bg-on-mark text-mark hover:bg-white hover:text-on-mark">{saving ? 'Saving…' : `Mark ${chosen.length} enrolled`}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
