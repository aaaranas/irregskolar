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

  return (
    <div className="space-y-2">
      <div className="flex rounded-full overflow-hidden h-3">
        {segments.map(({ key, color }) => {
          const pct = ((progress[key] || 0) / total) * 100
          if (pct === 0) return null
          return (
            <div key={key} className={color} style={{ width: `${pct}%` }} />
          )
        })}
        {/* Remaining */}
        <div className="bg-gray-200 flex-1" />
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {segments.map(({ key, color, label }) => (
          <span key={key} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
            {label}: {progress[key] || 0}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-xs text-gray-400">
          <span className="w-2.5 h-2.5 rounded-full bg-gray-200" />
          Not yet taken: {progress.untouched || 0}
        </span>
      </div>
    </div>
  )
}
