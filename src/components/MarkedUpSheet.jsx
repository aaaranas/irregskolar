import { motion } from 'motion/react'
import { Stamp } from './Stamp'
import { StatusMark } from './StatusMark'

const ROWS = [
  ['CMSC 11', 'Introduction to Computer Science', 'passed', '1.75'],
  ['MATH 53', 'Elementary Analysis I', 'passed', '2.50'],
  ['CMSC 21', 'Fundamentals of Programming', 'passed', '2.00'],
  ['CMSC 57', 'Discrete Structures 2', 'passed', '1.50'],
  ['MATH 54', 'Elementary Analysis II', 'failed', '5.00'],
  ['KAS 1', 'Kasaysayan ng Pilipinas', 'enrolled', ''],
  ['MATH 54', 'Elementary Analysis II', 'eligible', 'again!'],
  ['CMSC 123', 'Data Structures', 'eligible', ''],
]

/** Login page artwork: a checklist being marked by hand, on top of its copies. */
export function MarkedUpSheet() {
  return (
    <div aria-hidden="true" className="relative w-full max-w-[34rem]">
      {[['--copy-blue', 7, 30], ['--copy-yellow', 3.5, 14]].map(([color, rotate, x]) => (
        <motion.div key={color} className="absolute inset-0 border border-line" style={{ background: `rgb(var(${color}))` }}
          initial={{ rotate: -2, x: 0 }} animate={{ rotate, x }} transition={{ type: 'spring', stiffness: 60, damping: 14, delay: 0.2 }} />
      ))}
      <motion.div className="relative panel" initial={{ rotate: 0, y: 30, opacity: 0 }} animate={{ rotate: -2, y: 0, opacity: 1 }}>
        <div className="flex border-b-2 border-print px-5 pt-3 pb-1 justify-between items-end">
          <span><span className="block text-sm text-print">Name</span><span className="font-hand text-4xl leading-none text-pen">Juan dela Cruz</span></span>
          <span className="font-form text-2xl text-print pb-1">Checklist</span>
        </div>
        <ul>
          {ROWS.map(([code, title, status, note], i) => (
            <li key={i} className="flex items-center gap-3 px-5 h-12 border-b border-line">
              <Later delay={0.5 + i * 0.22}><StatusMark status={status} size={22} /></Later>
              <span className={`relative font-form text-xl w-24 ${status === 'eligible' ? 'text-on-mark' : status === 'locked' ? 'text-muted' : ''}`}>
                {status === 'eligible' && <motion.span className="absolute -inset-x-1.5 inset-y-0 bg-mark origin-left -skew-x-6" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.35, delay: 0.5 + i * 0.22 }} />}
                <span className="relative">{code}</span>
              </span>
              <span className="flex-1 truncate text-muted">{title}</span>
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 + i * 0.22 }}
                className={`font-hand text-3xl leading-none ${status === 'failed' ? 'text-failed' : 'text-pen'}`}>{note}</motion.span>
            </li>
          ))}
        </ul>
        <div className="h-24 px-5 flex items-center justify-between gap-4">
          <p className="font-hand text-3xl leading-[1.6rem] text-pen">Hinay-hinay,<br />basta kanunay.</p>
          <Stamp delay={2.6} tilt={-9} className="text-failed text-4xl border-4">Kaya pa!</Stamp>
        </div>
      </motion.div>
    </div>
  )
}

/** Holds a mark back until its turn, so the marks are drawn one after another. */
function Later({ delay, children }) {
  return <motion.span className="flex" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay, duration: 0.15 }}>{children}</motion.span>
}
