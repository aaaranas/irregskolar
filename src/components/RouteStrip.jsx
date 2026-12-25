import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { Jeepney } from './Jeepney'
import { StopMark } from './StopMark'
import { isDone, termLabel, termShort } from '../lib/status'
import { useCurriculum } from '../views/CurriculumContext'

/** "PHYSICS 82.1" -> "PHYS 82.1", so every code fits its column. */
const shortCode = code => (code.length <= 10) ? code : code.replace(/[A-Za-z]{6,}/g, w => w.slice(0, 4))

/**
 * The whole curriculum as one road. Each column is a term, each mark is a subject,
 * and the jeepney is parked where the student's completed units would put it.
 */
export function RouteStrip({ onTerm }) {
  const { terms, statusOf, openSubject, doneUnits, totalUnits } = useCurriculum()
  const scroller = useRef(null)
  const n = terms.length

  // Walk the terms in order, spending completed units, to find the position along the road.
  let left = doneUnits
  let position = 0
  for (const t of terms) {
    const units = t.subjects.reduce((sum, s) => sum + (s.units || 0), 0)
    if (left >= units) { left -= units; position += 1 } else { position += units ? left / units : 0; break }
  }
  const pct = (position / n) * 100

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = (el.scrollWidth * pct) / 100 - el.clientWidth / 2
    // Only on first view; after that the student controls the scroll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={scroller} className="panel overflow-x-auto">
      <div className="min-w-[68rem] pt-6 pr-28 pl-6 relative">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {terms.map((t, i) => (
            <div key={t.key} className="flex flex-col-reverse items-center gap-0.5">
              {t.subjects.map((s, j) => (
                <motion.button key={s.id} onClick={() => openSubject(s.id)} title={`${s.code}: ${s.title}`} aria-label={`${s.code}, open details`}
                  initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 24, delay: i * 0.05 + j * 0.02 }}
                  whileHover={{ scale: 1.3 }} className="group flex items-center gap-1.5 p-0.5 rounded">
                  <StopMark status={statusOf(s.id)} size={20} />
                  <span className="text-sm whitespace-nowrap w-[5.1rem] text-left text-muted group-hover:text-ink">{shortCode(s.code)}</span>
                </motion.button>
              ))}
            </div>
          ))}
        </div>

        <div className="relative h-[4.6rem] mt-3">
          <motion.div className="absolute bottom-0 w-36 -translate-x-1/2" initial={{ left: '0%' }} animate={{ left: `${Math.max(6, pct)}%` }}
            transition={{ type: 'spring', stiffness: 30, damping: 13 }}>
            <Jeepney moving={pct < 100} />
          </motion.div>
          <div className="absolute left-full bottom-0 ml-6 flex flex-col items-center">
            <span className="font-sign bg-failed text-surface px-2.5 py-1.5 rounded leading-none">GRAD</span>
            <span className="w-1.5 h-8 bg-ink dark:bg-line" />
          </div>
        </div>
        <div className="relative -ml-6 -mr-28 h-4 bg-ink dark:bg-line" aria-hidden="true">
          <motion.div className="absolute left-0 top-1.5 h-1 bg-sign" initial={{ width: 0 }} animate={{ width: `calc(1.5rem + (100% - 8.5rem) * ${Math.max(6, pct) / 100})` }}
            transition={{ type: 'spring', stiffness: 30, damping: 13 }} />
        </div>
        <div className="grid py-2" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {terms.map(t => {
            const done = t.subjects.filter(s => isDone(statusOf(s.id))).length
            return (
              <button key={t.key} onClick={() => onTerm(t.key)} aria-label={`${termLabel(t.year, t.semester)}: ${done} of ${t.subjects.length} done`}
                className="mx-1 py-1.5 rounded text-center hover:bg-sunken">
                <span className="font-sign text-lg leading-none">{termShort(t.year, t.semester)}</span>
                <span className="block text-sm text-muted tabular-nums">{done} of {t.subjects.length}</span>
              </button>
            )
          })}
        </div>
      </div>
      <span className="sr-only">{doneUnits} of {totalUnits} units completed.</span>
    </div>
  )
}
