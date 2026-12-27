import { useMemo, useSyncExternalStore } from 'react'
import { BUILT_IN, getState, subscribe } from '../lib/store'
import { getEligibleSubjects, getProgressSummary } from '../lib/eligibility'

export const useStore = () => useSyncExternalStore(subscribe, getState)

/** The chosen program, the student's marks in it, and what those marks open up. */
export function useStudent() {
  const { data } = useStore()
  const program = [...BUILT_IN, ...data.programs].find(p => p.id === data.programId)

  const { allSubjects, prerequisites } = useMemo(() => {
    const id = code => `${program.id}/${code}`
    return {
      allSubjects: program.subjects
        .map(([code, title, units, year_level, semester]) => ({ id: id(code), code, title, units, year_level, semester }))
        .sort((a, b) => (a.year_level ?? 9) - (b.year_level ?? 9) || (a.semester ?? 9) - (b.semester ?? 9)),
      prerequisites: program.prerequisites.map(([subject, needs]) => ({ subject_id: id(subject), required_subject_id: id(needs) })),
    }
  }, [program])

  const studentSubjects = useMemo(
    () => allSubjects.filter(s => data.records[s.id]).map(s => ({ subject_id: s.id, ...data.records[s.id] })),
    [allSubjects, data.records])
  const eligible = useMemo(() => getEligibleSubjects(allSubjects, prerequisites, studentSubjects), [allSubjects, prerequisites, studentSubjects])
  const progress = useMemo(() => getProgressSummary(allSubjects, studentSubjects), [allSubjects, studentSubjects])

  return { program, allSubjects, prerequisites, studentSubjects, eligible, progress }
}
