import { motion } from 'motion/react'

/** Filter that makes stamps look unevenly inked. Rendered once, in main.jsx. */
export function StampInk() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id="stamp-ink" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.2" result="holes" />
        <feComposite in="SourceGraphic" in2="holes" operator="in" />
      </filter>
    </svg>
  )
}

/** A rubber stamp that comes down on the page. Give it a `key` to make it land again. */
export function Stamp({ children, tilt = -6, delay = 0, className = '' }) {
  return (
    <motion.span className={`stamp ${className}`}
      initial={{ scale: 2.4, opacity: 0, rotate: tilt - 10 }} animate={{ scale: 1, opacity: 1, rotate: tilt }} exit={{ opacity: 0, scale: 1.2 }}
      transition={{ type: 'spring', stiffness: 620, damping: 26, delay }}>
      {children}
    </motion.span>
  )
}

/** Full-page loading state: a hand stamp working through the pile. */
export function PaperLoader({ children }) {
  return (
    <div className="min-h-screen grid place-content-center justify-items-center gap-6 p-6" role="status">
      <svg viewBox="0 0 160 130" className="w-44" aria-hidden="true">
        <g stroke="rgb(var(--line))" strokeWidth="1.5">
          <path d="M34 84h110l-14 40H20Z" fill="rgb(var(--copy-blue))" /><path d="M30 78h110l-14 40H16Z" fill="rgb(var(--copy-yellow))" /><path d="M26 72h110l-14 40H12Z" fill="rgb(var(--surface))" />
        </g>
        <path d="M66 86h32l-3 12H62Z" fill="none" stroke="rgb(var(--print))" strokeWidth="3" />
        <motion.g animate={{ y: [-24, 0, 0, -24] }} transition={{ repeat: Infinity, duration: 1.1, times: [0, 0.35, 0.5, 1], ease: 'easeInOut' }}>
          <circle cx="81" cy="38" r="12" fill="rgb(var(--print))" /><path d="M76 46h10l3 26H73Z" fill="rgb(var(--print))" /><rect x="58" y="70" width="46" height="14" rx="2" fill="rgb(var(--ink))" />
        </motion.g>
      </svg>
      <p className="text-muted">{children}</p>
    </div>
  )
}
