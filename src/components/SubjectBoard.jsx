import { motion } from 'motion/react'
import { Icon } from './Icon'

/** An open subject that others wait on, painted as a jeepney route board. */
export function SubjectBoard({ subject, waiting, selected, onToggle, onOpen }) {
  return (
    <motion.article layout whileHover={{ rotate: -0.8, y: -3 }} exit={{ opacity: 0, scale: 0.9 }}
      className={`board p-5 flex flex-col gap-4 ${selected ? 'outline outline-4 outline-offset-2 outline-route' : ''}`}>
      <button onClick={() => onOpen(subject.id)} className="text-left flex-1 rounded">
        <h3 className="font-sign text-[1.7rem] leading-none">{subject.code}</h3>
        <p className="mt-2 leading-snug">{subject.title}</p>
      </button>
      <div className="flex items-end justify-between gap-3">
        <p className="leading-snug"><strong>{waiting} waiting on it</strong><br />{subject.units} units</p>
        {onToggle && (
          <button onClick={() => onToggle(subject.id)} aria-pressed={selected}
            className="btn px-3.5 bg-on-sign text-sign hover:bg-white hover:text-on-sign">
            {selected ? <><Icon name="check" className="w-4 h-4" /> In load</> : 'Add to load'}
          </button>
        )}
      </div>
    </motion.article>
  )
}
