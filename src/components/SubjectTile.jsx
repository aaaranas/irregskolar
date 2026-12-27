import { motion } from 'motion/react'
import { Check } from 'lucide-react'
import { useChanged } from './StatusMark'
import { STATUS, isDone } from '../lib/status'

// Solid once done, half full while enrolled, outlined when open to take, flat grey when not yet open.
const LOOK = {
  passed:     'border-ink text-surface',
  waived:     'border-muted text-surface',
  enrolled:   'border-ink bg-[linear-gradient(to_top,rgb(var(--mark))_27%,rgb(var(--surface))_27%)]',
  incomplete: 'border-ink border-dashed bg-surface',
  failed:     'border-failed bg-surface',
  eligible:   'border-ink bg-surface hover:bg-sunken',
  locked:     'border-transparent bg-band text-muted hover:border-line',
}
const NAMED = ['waived', 'enrolled', 'incomplete', 'failed']

/**
 * One subject on a board. `note` replaces the units or status in the bottom left corner, and `aside` the grade in the right.
 * `alert` prints the note in red.
 */
export function SubjectTile({ subject, status, grade, action, note, aside, alert, dim, focus, className = '', ...events }) {
  const changed = useChanged(status)
  const done = isDone(status)
  const grading = status !== 'enrolled' && grade ? (Number(grade) ? Number(grade).toFixed(2) : grade) : null
  const corner = aside ?? grading
  const red = alert || status === 'failed'
  return (
    <button {...events} data-tile={subject.id} title={subject.title} aria-label={`${subject.code}, ${subject.title}. ${action}`}
      className={`relative w-full h-24 flex flex-col overflow-hidden rounded-tile border-2 px-2 py-1.5 text-left transition-opacity duration-150 ${LOOK[status]} ${dim ? 'opacity-25' : ''} ${focus ? 'ring-4 ring-ink/25' : ''} ${className}`}>
      {done && (
        <motion.span aria-hidden="true" className={`absolute -inset-0.5 origin-bottom ${status === 'passed' ? 'bg-ink' : 'bg-muted'}`}
          initial={changed ? { scaleY: 0 } : false} animate={{ scaleY: 1 }} transition={{ duration: 0.22, ease: 'easeOut' }} />
      )}
      <span className={`relative font-bold leading-tight whitespace-nowrap [font-stretch:78%] ${status === 'failed' ? 'text-failed' : ''}`}>{subject.code}</span>
      <span className="relative mt-0.5 text-[0.8rem] leading-[1.15] [font-stretch:82%] line-clamp-3">{subject.title}</span>
      <span className={`relative mt-auto flex items-center justify-between gap-1 text-[0.8rem] leading-none tabular-nums [font-stretch:85%] ${red ? 'text-failed font-bold' : ''}`}>
        <span className="whitespace-nowrap">{note ?? (status === 'passed' ? <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} /> : NAMED.includes(status) ? STATUS[status].label : `${subject.units} unit${subject.units === 1 ? '' : 's'}`)}</span>
        {corner && <strong className="whitespace-nowrap">{corner}</strong>}
      </span>
    </button>
  )
}
