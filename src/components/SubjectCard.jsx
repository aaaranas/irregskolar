import { Icon } from './Icon'

const STATUS_STYLES = {
  passed:     'bg-green-50 dark:bg-green-500/10 text-green-800 dark:text-green-300 border-green-200 dark:border-green-500/20',
  failed:     'bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-300 border-red-200 dark:border-red-500/20',
  enrolled:   'bg-blue-50 dark:bg-blue-500/10 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-500/20',
  waived:     'bg-purple-50 dark:bg-purple-500/10 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-500/20',
  incomplete: 'bg-yellow-50 dark:bg-yellow-500/10 text-yellow-800 dark:text-yellow-300 border-yellow-200 dark:border-yellow-500/20',
  eligible:   'bg-amber-50 dark:bg-amber-500/10 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-500/25',
  locked:     'bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10',
}

const ACCENT = {
  passed: 'before:bg-green-500', failed: 'before:bg-red-500', enrolled: 'before:bg-blue-500',
  waived: 'before:bg-purple-500', incomplete: 'before:bg-yellow-500', eligible: 'before:bg-amber-500',
  locked: 'before:bg-slate-300',
}

const STATUS_DOT = {
  passed:     'bg-green-500',
  failed:     'bg-red-500',
  enrolled:   'bg-blue-500',
  waived:     'bg-purple-500',
  incomplete: 'bg-yellow-500',
  eligible:   'bg-amber-500',
  locked:     'bg-slate-300',
}

const STATUS_LABELS = {
  passed:     'Passed',
  failed:     'Failed',
  enrolled:   'Enrolled',
  waived:     'Waived',
  incomplete: 'Incomplete',
  eligible:   'Available',
  locked:     'Not yet taken',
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
 * @param {{ subject, status, grade, onStatusChange, selectable, prereqCodes, unlocks }}
 */
export function SubjectCard({
  subject, status = 'locked', grade, onStatusChange, selectable = false,
  prereqCodes = [], unlocks = 0,
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-4 pl-5 space-y-3 shadow-card transition-all duration-200
                  hover:shadow-card-hover hover:-translate-y-0.5 ${STATUS_STYLES[status]}
                  before:content-[''] before:absolute before:left-0 before:top-0 before:h-full before:w-1.5 ${ACCENT[status]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-sm tracking-tight">{subject.code}</p>
          <p className="text-xs mt-0.5 leading-snug opacity-90">{subject.title}</p>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1">
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10">
            {subject.units}u
          </span>
          {status === 'eligible' && unlocks > 0 && (
            <span
              title={`Passing this unlocks ${unlocks} more subject${unlocks !== 1 ? 's' : ''}`}
              className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-200/70 text-amber-900"
            >
              <Icon name="unlock" className="w-3 h-3" /> {unlocks}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
          <span className={`w-2 h-2 rounded-full ${STATUS_DOT[status]}`} />
          {STATUS_LABELS[status]}
          {grade ? ` · ${grade}` : ''}
        </span>
        <span className="text-[11px] font-medium opacity-50">
          Y{subject.year_level} S{subject.semester}
        </span>
      </div>

      {prereqCodes.length > 0 && (
        <p className="text-[11px] leading-snug opacity-70 border-t border-black/5 dark:border-white/10 pt-2">
          <span className="font-medium">Requires:</span> {prereqCodes.join(', ')}
        </p>
      )}

      {onStatusChange && selectable && (
        <select
          value={status === 'locked' || status === 'eligible' ? '' : status}
          onChange={e => onStatusChange(subject.id, e.target.value)}
          aria-label={`Status for ${subject.code}`}
          className="w-full text-xs py-2 px-2.5 rounded-lg border border-black/10 dark:border-white/15 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200
                     cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500/50"
        >
          {SELECTABLE_STATUSES.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}

      {onStatusChange && !selectable && status === 'eligible' && (
        <button
          onClick={() => onStatusChange(subject.id, 'enrolled')}
          className="w-full text-xs py-2 rounded-lg bg-amber-600 text-white font-medium
                     hover:bg-amber-700 active:scale-[0.99] transition-all"
        >
          Mark as enrolled
        </button>
      )}
    </div>
  )
}
