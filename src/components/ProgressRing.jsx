import { useEffect, useState } from 'react'

/**
 * Animated circular progress indicator.
 * @param {{ value: number, size?: number, stroke?: number, label?: string }}
 */
export function ProgressRing({ value, size = 132, stroke = 11, label = 'complete' }) {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setPct(value))
    return () => cancelAnimationFrame(id)
  }, [value])

  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (Math.min(100, Math.max(0, pct)) / 100) * circ

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#1c5440" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e7ede9" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ringGrad)"
          strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.21,1,0.4,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold font-display text-slate-900 dark:text-slate-100 tabular-nums">{Math.round(pct)}%</span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{label}</span>
      </div>
    </div>
  )
}
