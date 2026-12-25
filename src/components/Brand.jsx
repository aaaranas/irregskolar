/** Wordmark: a form in triplicate, ticked. */
export function Brand({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-form text-2xl leading-none ${className}`}>
      <img src="/favicon.svg" alt="" className="w-8 h-8" />
      IrregSkolar
    </span>
  )
}
