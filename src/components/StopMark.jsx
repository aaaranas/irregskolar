import { motion } from 'motion/react'
import { cssColor, STATUS } from '../lib/status'

/** The status symbol used everywhere. Shape changes with status, so colour is never the only cue. */
export function StopMark({ status = 'locked', size = 20, className = '' }) {
  const c = cssColor(status)
  const bg = 'rgb(var(--surface))'
  const cut = { fill: 'none', stroke: bg, strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={`shrink-0 ${className}`} role="img" aria-label={STATUS[status]?.label}>
      <motion.g key={status} initial={{ scale: 0.4 }} animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 18 }}>
        {status === 'passed' && <><circle cx="10" cy="10" r="9" fill={c} /><path d="m5.8 10.4 2.9 2.9 5.6-6" {...cut} /></>}
        {status === 'waived' && <><rect x="3" y="3" width="14" height="14" rx="2" fill={c} transform="rotate(45 10 10)" /><path d="m6.8 10.3 2.2 2.2 4.2-4.5" {...cut} strokeWidth="2.2" /></>}
        {status === 'enrolled' && <><circle cx="10" cy="10" r="7.5" fill={bg} stroke={c} strokeWidth="3" /><circle cx="10" cy="10" r="3.2" fill={c} /></>}
        {status === 'incomplete' && <><circle cx="10" cy="10" r="7.5" fill={bg} stroke={c} strokeWidth="3" /><path d="M10 2.5a7.5 7.5 0 0 1 0 15Z" fill={c} /></>}
        {status === 'failed' && <><circle cx="10" cy="10" r="9" fill={c} /><path d="m7 7 6 6m0-6-6 6" {...cut} /></>}
        {status === 'eligible' && <circle cx="10" cy="10" r="7.5" fill={c} stroke="rgb(var(--ink))" strokeWidth="2.6" />}
        {status === 'locked' && <circle cx="10" cy="10" r="6.5" fill={bg} stroke={c} strokeOpacity=".65" strokeWidth="2" />}
      </motion.g>
    </svg>
  )
}
