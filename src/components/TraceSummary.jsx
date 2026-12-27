/** Says in words what the connection lines show. */
export function TraceSummary({ trace }) {
  return trace
    ? <><strong className="text-ink">{trace.code}</strong> needs {trace.before.size} and opens {trace.after.size}, counting every step.</>
    : 'Hover over a subject to see what it needs and what it opens.'
}
