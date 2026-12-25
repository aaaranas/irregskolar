/** Wordmark: the route bends, then arrives. */
export function Brand({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-sign text-xl leading-none ${className}`}>
      <img src="/favicon.svg" alt="" className="w-8 h-8" />
      IrregSkolar
    </span>
  )
}
