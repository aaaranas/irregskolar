const STATUS_STYLES = {
  passed:     'bg-green-100 text-green-800 border-green-200',
  failed:     'bg-red-100 text-red-800 border-red-200',
  enrolled:   'bg-blue-100 text-blue-800 border-blue-200',
  waived:     'bg-purple-100 text-purple-800 border-purple-200',
  incomplete: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  eligible:   'bg-amber-50 text-amber-800 border-amber-300',
  locked:     'bg-gray-100 text-gray-500 border-gray-200',
}

const STATUS_LABELS = {
  passed:     'Passed',
  failed:     'Failed',
  enrolled:   'Enrolled',
  waived:     'Waived',
  incomplete: 'Incomplete',
  eligible:   'Available',
  locked:     'Locked',
}

// Statuses a student can assign to a subject (for marking past semesters).
const SELECTABLE_STATUSES = [
  { value: '',           label: 'Not yet taken' },
  { value: 'passed',     label: 'Passed' },
  { value: 'failed',     label: 'Failed' },
  { value: 'enrolled',   label: 'Currently enrolled' },
  { value: 'waived',     label: 'Waived / credited' },
  { value: 'incomplete', label: 'Incomplete (INC)' },
]

/**
 * @param {{ subject, status, grade, onStatusChange, selectable }}
 */
export function SubjectCard({ subject, status = 'locked', grade, onStatusChange, selectable = false }) {
  return (
    <div className={`rounded-xl border p-4 space-y-2 ${STATUS_STYLES[status]}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-sm">{subject.code}</p>
          <p className="text-xs mt-0.5 leading-snug">{subject.title}</p>
        </div>
        <span className="text-xs font-medium whitespace-nowrap">
          {subject.units} units
        </span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">
          {STATUS_LABELS[status]}
          {grade ? ` · ${grade}` : ''}
        </span>
        <span className="text-xs opacity-60">
          Y{subject.year_level} S{subject.semester}
        </span>
      </div>

      {onStatusChange && selectable && (
        <select
          value={status === 'locked' || status === 'eligible' ? '' : status}
          onChange={e => onStatusChange(subject.id, e.target.value)}
          className="w-full mt-1 text-xs py-1.5 px-2 rounded-lg border border-black/10 bg-white/70 text-gray-700 focus:outline-none focus:ring-1 focus:ring-green-500"
        >
          {SELECTABLE_STATUSES.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}

      {onStatusChange && !selectable && status === 'eligible' && (
        <button
          onClick={() => onStatusChange(subject.id, 'enrolled')}
          className="w-full mt-1 text-xs py-1.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors"
        >
          Mark as enrolled
        </button>
      )}
    </div>
  )
}
