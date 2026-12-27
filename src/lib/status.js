/** One place for what each status is called and which colour token it uses. */
export const STATUS = {
  passed:     { label: 'Passed',        color: 'ink' },
  enrolled:   { label: 'Enrolled',      color: 'ink' },
  waived:     { label: 'Credited',      color: 'ink' },
  incomplete: { label: 'Incomplete',    color: 'ink' },
  failed:     { label: 'Failed',        color: 'failed' },
  eligible:   { label: 'Available',     color: 'mark' },
  locked:     { label: 'Not yet open',  color: 'muted' },
}

export const PICKABLE = [
  { value: '',           label: 'Not taken' },
  { value: 'passed',     label: 'Passed' },
  { value: 'enrolled',   label: 'Enrolled' },
  { value: 'waived',     label: 'Credited' },
  { value: 'incomplete', label: 'Incomplete' },
  { value: 'failed',     label: 'Failed' },
]

export const isDone = status => status === 'passed' || status === 'waived'
export const cssColor = status => `rgb(var(--${STATUS[status]?.color ?? 'muted'}))`

export function termLabel(year, semester) {
  if (!year) return 'Unscheduled'
  if (semester === 3) return `Year ${year}, midyear`
  return semester ? `Year ${year}, sem ${semester}` : `Year ${year}`
}
export const termShort = (year, semester) => (year ? `${year}${semester === 3 ? 'M' : semester ? `.${semester}` : ''}` : '?')
