const PASSED = ['0,1', '1,2', '2,1', '3,0']

/** The mark: a curriculum grid whose passed subjects make a check. public/favicon.svg and the app icons use the same grid. */
function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="w-8 h-8 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="7" className="fill-ink" />
      {[0, 1, 2].flatMap(y => [0, 1, 2, 3].map(x => (
        <rect key={`${x},${y}`} x={2.5 + 7 * x} y={6 + 7 * y} width="6" height="6" rx="1" className="fill-surface" opacity={PASSED.includes(`${x},${y}`) ? 1 : 0.22} />
      )))}
    </svg>
  )
}

export function Brand({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-form text-2xl leading-none ${className}`}>
      <Mark />
      IrregSkolar
    </span>
  )
}
