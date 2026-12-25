import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'
import { getEligibleSubjects, getProgressSummary } from '../lib/eligibility'

/**
 * Loads a student's full curriculum data and computes eligibility.
 */
export function useStudentCurriculum(studentId, programId) {
  const [allSubjects,    setAllSubjects]    = useState([])
  const [prerequisites,  setPrerequisites]  = useState([])
  const [studentSubjects,setStudentSubjects]= useState([])
  const [loading,        setLoading]        = useState(true)
  const [error,          setError]          = useState(null)

  const load = useCallback(async () => {
    if (!studentId || !programId) return
    setLoading(true)
    setError(null)

    try {
      const [
        { data: subjects,  error: e1 },
        { data: prereqs,   error: e2 },
        { data: taken,     error: e3 },
      ] = await Promise.all([
        supabase.from('subjects').select('*').eq('program_id', programId).order('year_level').order('semester'),
        supabase.from('prerequisites').select('*'),
        supabase.from('student_subjects').select('*').eq('student_id', studentId),
      ])

      if (e1 || e2 || e3) throw e1 || e2 || e3

      setAllSubjects(subjects    || [])
      setPrerequisites(prereqs   || [])
      setStudentSubjects(taken   || [])
    } catch (err) {
      console.error('useStudentCurriculum error:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [studentId, programId])

  useEffect(() => { load() }, [load])

  const eligible = useMemo(
    () => getEligibleSubjects(allSubjects, prerequisites, studentSubjects),
    [allSubjects, prerequisites, studentSubjects])
  const progress = useMemo(() => getProgressSummary(allSubjects, studentSubjects), [allSubjects, studentSubjects])

  const current = useRef(studentSubjects)
  current.current = studentSubjects

  /**
   * Show the change immediately, save it, and put the affected rows back if saving fails.
   * An empty status clears the record. `grade` is only written when it is passed in.
   */
  const save = useCallback(async (subjectIds, status, grade) => {
    if (!studentId || subjectIds.length === 0) return { error: null }
    const ids = new Set(subjectIds)
    const before = current.current.filter(r => ids.has(r.subject_id))
    const beforeById = new Map(before.map(r => [r.subject_id, r]))
    const gradePatch = grade === undefined ? {} : { grade }
    const next = status
      ? subjectIds.map(subject_id => ({ ...beforeById.get(subject_id), student_id: studentId, subject_id, status, ...gradePatch }))
      : []

    setStudentSubjects(rows => [...rows.filter(r => !ids.has(r.subject_id)), ...next])

    const { error } = status
      ? await supabase.from('student_subjects').upsert(
          subjectIds.map(subject_id => ({ student_id: studentId, subject_id, status, ...gradePatch })))
      : await supabase.from('student_subjects').delete().eq('student_id', studentId).in('subject_id', subjectIds)

    if (error) setStudentSubjects(rows => [...rows.filter(r => !ids.has(r.subject_id)), ...before])
    return { error }
  }, [studentId])

  const updateSubjectStatus = useCallback((id, status, grade = null) => save([id], status, grade), [save])
  const setManyStatuses = useCallback((ids, status) => save(ids, status), [save])

  return {
    allSubjects,
    prerequisites,
    studentSubjects,
    eligible,
    progress,
    loading,
    error,
    updateSubjectStatus,
    setManyStatuses,
    refresh: load,
  }
}
