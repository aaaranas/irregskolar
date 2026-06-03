/**
 * Shows a horizontal progress bar broken down by subject status.
 * @param {{ progress: { passed, failed, enrolled, waived, incomplete, untouched }, total }}
 */
export function ProgressBar({ progress, total }) {
  if (!total) return null

  const segments = [
    { key: 'passed',     color: 'bg-green-500',  label: 'Passed'     },
    { key: 'enrolled',   color: 'bg-blue-500',   label: 'Enrolled'   },
    { key: 'waived',     color: 'bg-purple-500', label: 'Waived'     },
    { key: 'incomplete', color: 'bg-yellow-500', label: 'Incomplete' },
    { key: 'failed',     color: 'bg-red-500',    label: 'Failed'     },
  ]

  const done = (progress.passed || 0) + (progress.waived || 0)
  const pctDone = Math.round((done / total) * 100)

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Curriculum progress</span>
        <span className="text-xs font-semibold text-brand-700">{pctDone}% complete</span>
      </div>

      <div className="flex rounded-full overflow-hidden h-2.5 bg-slate-200/80 dark:bg-slate-700/60">
        {segments.map(({ key, color }) => {
          const pct = ((progress[key] || 0) / total) * 100
          if (pct === 0) return null
          return <div key={key} className={`${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
        })}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {segments.map(({ key, color, label }) => (
          <span key={key} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
            {label}: <span className="font-medium text-slate-700 dark:text-slate-200">{progress[key] || 0}</span>
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
          Not yet taken: {progress.untouched || 0}
        </span>
      </div>
    </div>
  )
}
