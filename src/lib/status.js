/** One place for what each status is called. */
export const STATUS = {
  passed:     { label: 'Passed' },
  enrolled:   { label: 'Enrolled' },
  waived:     { label: 'Credited' },
  incomplete: { label: 'Incomplete' },
  failed:     { label: 'Failed' },
  eligible:   { label: 'Available' },
  locked:     { label: 'Not yet open' },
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

export function termLabel(year, semester) {
  if (!year) return 'Unscheduled'
  if (semester === 3) return `Year ${year}, midyear`
  return semester ? `Year ${year}, sem ${semester}` : `Year ${year}`
}
export const termShort = (year, semester) => (year ? `${year}${semester === 3 ? 'M' : semester ? `.${semester}` : ''}` : '?')
