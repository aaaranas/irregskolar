import { motion } from 'motion/react'
import { StatusMark, useChanged } from './StatusMark'

const RING = 'M62 4C30-1 3 8 3 21c0 13 24 17 50 16 27-1 45-7 44-19C96 6 70 2 40 6'

/**
 * One subject on the checklist: ticked, circled or highlighted according to its status.
 * `compact` drops the title, for the one-column-per-term sheet.
 */
export function SubjectRow({ subject, status, grade, onClick, action, compact = false }) {
  const changed = useChanged(status)
  const open = status === 'eligible'
  const showGrade = grade && status !== 'enrolled'
  const tone = open ? 'text-on-mark' : status === 'locked' ? 'text-muted' : ''
  return (
    <button onClick={onClick} title={compact ? subject.title : undefined} aria-label={`${subject.code}, ${subject.title}. ${action}`}
      className={`w-full flex items-center text-left hover:bg-sunken ${compact ? 'gap-1.5 px-1.5 h-9' : 'gap-3 px-3 py-2 min-h-[2.9rem]'}`}>
      <StatusMark status={status} size={compact ? 17 : 20} />
      <span className={compact ? 'min-w-0' : 'flex-1 min-w-0'}>
        <span className={`relative inline-block font-bold whitespace-nowrap ${tone} ${compact ? '[font-stretch:62%]' : 'mr-2.5'} ${compact && subject.code.length > 12 ? 'tracking-tight [word-spacing:0.12em]' : ''}`}>
          {open && <motion.span aria-hidden="true" className="absolute -inset-x-1.5 inset-y-0 bg-mark origin-left"
            initial={changed ? { scaleX: 0 } : false} animate={{ scaleX: 1 }} transition={{ duration: 0.3, delay: 0.15, ease: 'easeOut' }} />}
          <span className="relative">{subject.code}</span>
          {status === 'enrolled' && (
            <svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute -left-2 -top-1 w-[calc(100%+1rem)] h-[calc(100%+0.5rem)] overflow-visible">
              <motion.path d={RING} fill="none" stroke="rgb(var(--pen))" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round"
                initial={changed ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} />
            </svg>
          )}
        </span>
        {!compact && <span className="text-muted">{subject.title}</span>}
      </span>
      {showGrade && <span className={`ml-auto tabular-nums ${compact ? 'text-sm [font-stretch:75%]' : ''} ${status === 'failed' ? 'text-failed' : 'text-pen'}`}>{Number(grade) ? Number(grade).toFixed(2) : grade}</span>}
    </button>
  )
}
