import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'
import { getEligibleSubjects, getProgressSummary } from '../lib/eligibility'

/**
 * Loads a student's full curriculum data and computes eligibility.
 */
export function useStudentCurriculum(studentId, programId) {
  const [allSubjects,    setAllSubjects]    = useState([])
  const [prerequisites,  setPrerequisites]  = useState([])
  const [studentSubjects,setStudentSubjects]= useState([])
  const [eligible,       setEligible]       = useState([])
  const [progress,       setProgress]       = useState({})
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
      setEligible(getEligibleSubjects(subjects || [], prereqs || [], taken || []))
      setProgress(getProgressSummary(subjects || [], taken || []))
    } catch (err) {
      console.error('useStudentCurriculum error:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [studentId, programId])

  useEffect(() => { load() }, [load])

  /**
   * Update a single subject's status (e.g. mark as passed/failed).
   */
  const updateSubjectStatus = useCallback(async (subjectId, status, grade = null) => {
    // An empty/null status means "clear this record" (subject not yet taken).
    if (!status) {
      const { error } = await supabase
        .from('student_subjects')
        .delete()
        .eq('student_id', studentId)
        .eq('subject_id', subjectId)
      if (!error) await load()
      return { error }
    }

    const { error } = await supabase
      .from('student_subjects')
      .upsert({ student_id: studentId, subject_id: subjectId, status, grade })

    if (!error) await load() // refresh after update
    return { error }
  }, [studentId, load])

  /**
   * Set the same status for many subjects at once (e.g. "mark a whole semester
   * as passed"). An empty/null status clears the records. One round-trip + one refresh.
   */
  const setManyStatuses = useCallback(async (subjectIds, status) => {
    if (!studentId || subjectIds.length === 0) return { error: null }

    const { error } = status
      ? await supabase.from('student_subjects').upsert(
          subjectIds.map(subject_id => ({ student_id: studentId, subject_id, status }))
        )
      : await supabase.from('student_subjects')
          .delete()
          .eq('student_id', studentId)
          .in('subject_id', subjectIds)

    if (!error) await load()
    return { error }
  }, [studentId, load])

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
