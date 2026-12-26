import { useRef } from 'react'
import { motion } from 'motion/react'
import { cssColor, STATUS } from '../lib/status'

/** True once `value` differs from what it was on first render, so marks only animate when they change. */
export function useChanged(value) {
  const first = useRef(value)
  const changed = useRef(false)
  if (value !== first.current) changed.current = true
  return changed.current
}

/** A printed checkbox with a pen mark in it. The mark's shape changes with status, not only its colour. */
export function StatusMark({ status = 'locked', size = 20, className = '' }) {
  const changed = useChanged(status)
  const c = cssColor(status)
  const pen = {
    fill: 'none', stroke: c, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round',
    initial: changed ? { pathLength: 0 } : false, animate: { pathLength: 1 }, transition: { duration: 0.22, ease: 'easeOut' },
  }
  const open = status === 'eligible'
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={`shrink-0 overflow-visible ${className}`} role="img" aria-label={STATUS[status]?.label}>
      <rect x="2" y="3" width="15" height="15" rx="1" fill={open ? c : 'rgb(var(--surface))'}
        stroke={open ? 'rgb(var(--ink))' : 'rgb(var(--muted))'} strokeOpacity={status === 'locked' ? 0.6 : 1} strokeWidth={open ? 2 : 1.4} />
      <g key={status}>
        {status === 'passed' && <motion.path d="M4.5 10.5 8.5 15 19 1.5" {...pen} />}
        {status === 'waived' && <motion.path d="M5 15.5 14.5 5.5M9.5 15.5 14.5 10.5" {...pen} strokeWidth={2.4} />}
        {status === 'enrolled' && <motion.circle cx="9.5" cy="10.5" r="3" {...pen} strokeWidth={3.4} />}
        {status === 'incomplete' && <motion.path d="M5.5 10.5h8" {...pen} />}
        {status === 'failed' && <motion.path d="M4 5 16 17M16.5 4 3.5 17" {...pen} />}
      </g>
    </svg>
  )
}
