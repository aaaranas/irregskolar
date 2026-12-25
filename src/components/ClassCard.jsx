import { AnimatePresence, motion } from 'motion/react'
import { Stamp } from './Stamp'

/** An open subject that others wait on, as a class card. Adding it to the load stamps it. */
export function ClassCard({ subject, waiting, selected = false, onToggle, onOpen }) {
  return (
    <motion.article layout whileHover={{ y: -4, rotate: -0.6 }} exit={{ opacity: 0, y: -30, rotate: 5 }} className="panel relative h-full flex flex-col">
      <button onClick={() => onOpen(subject.id)} className="text-left flex-1 px-4 pt-4 pb-3 hover:bg-sunken transition-colors">
        <h3 className="font-form text-[2.1rem] leading-none"><span className="bg-mark text-on-mark px-1.5 -mx-1.5 box-decoration-clone">{subject.code}</span></h3>
        <p className="mt-2 leading-snug">{subject.title}</p>
      </button>
      <dl className="grid grid-cols-[1fr_2fr] border-t-2 border-print">
        <div className="px-4 py-1.5"><dt className="text-sm text-print">Units</dt><dd className="font-bold text-lg leading-tight tabular-nums">{subject.units}</dd></div>
        <div className="px-4 py-1.5 border-l border-line"><dt className="text-sm text-print">Waiting on it</dt><dd className="font-bold text-lg leading-tight tabular-nums">{waiting}</dd></div>
      </dl>
      {onToggle && (
        <button onClick={() => onToggle(subject.id)} aria-pressed={selected} className="border-t border-line py-3 font-bold text-pen hover:bg-pen hover:text-on-pen transition-colors">
          {selected ? 'Take out of load' : 'Add to load'}
        </button>
      )}
      <AnimatePresence>
        {selected && <span key="s" className="absolute right-3 bottom-[3.9rem] pointer-events-none"><Stamp tilt={-7} className="text-pen text-2xl bg-surface">In load</Stamp></span>}
      </AnimatePresence>
    </motion.article>
  )
}
