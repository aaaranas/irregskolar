import { useRef } from 'react'
import { motion } from 'motion/react'
import { STATUS } from '../lib/status'

/** True once `value` differs from what it was on first render, so marks only animate when they change. */
export function useChanged(value) {
  const first = useRef(value)
  const changed = useRef(false)
  if (value !== first.current) changed.current = true
  return changed.current
}

const INK = 'rgb(var(--ink))', MUTED = 'rgb(var(--muted))', SURFACE = 'rgb(var(--surface))', FAILED = 'rgb(var(--failed))'
const BOX = {
  passed:     { fill: INK, stroke: INK },
  waived:     { fill: MUTED, stroke: MUTED },
  enrolled:   { fill: SURFACE, stroke: INK },
  incomplete: { fill: SURFACE, stroke: INK, strokeDasharray: '3 2.4' },
  failed:     { fill: SURFACE, stroke: FAILED },
  eligible:   { fill: SURFACE, stroke: INK },
  locked:     { fill: 'rgb(var(--line))', stroke: 'rgb(var(--line))' },
}

/** A small version of a subject tile. Fill, outline and glyph all change with status, so it never relies on colour. */
export function StatusMark({ status = 'locked', size = 20 }) {
  const changed = useChanged(status)
  const line = {
    fill: 'none', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round',
    initial: changed ? { pathLength: 0 } : false, animate: { pathLength: 1 }, transition: { duration: 0.2, ease: 'easeOut' },
  }
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className="shrink-0" role="img" aria-label={STATUS[status]?.label}>
      <rect x="2" y="2" width="16" height="16" rx="2.5" strokeWidth="2" {...BOX[status]} />
      <g key={status}>
        {status === 'passed' && <motion.path d="m6 10.4 2.8 2.8L14 7.2" stroke={SURFACE} {...line} />}
        {status === 'waived' && <motion.path d="M6.5 13.5l7-7" stroke={SURFACE} {...line} />}
        {status === 'enrolled' && <path d="M3 10.5h14V15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill={INK} opacity="0.55" />}
        {status === 'failed' && <motion.path d="m6.8 6.8 6.4 6.4M13.2 6.8l-6.4 6.4" stroke={FAILED} {...line} />}
      </g>
    </svg>
  )
}
