/**
 * planner.js
 * Builds a "best plan for your remaining subjects" — a term-by-term schedule
 * that gets the student to graduation as quickly as possible while respecting:
 *   1. explicit prerequisites (a subject can't be taken before its prereqs), and
 *   2. (optionally) the recommended year/semester sequence from the study plan,
 *      used as a fallback ordering when explicit prerequisites are missing.
 *
 * Subjects already passed / waived / enrolled are treated as done.
 */

const DONE_STATUSES = new Set(['passed', 'waived', 'enrolled'])

/** Sequence rank of a subject's recommended term. Nulls sort last. */
function termIndex(subject) {
  const y = subject.year_level ?? 99
  const s = subject.semester ?? 9
  return y * 10 + s
}

/**
 * @param {Array} allSubjects     - { id, code, title, units, year_level, semester }
 * @param {Array} prerequisites   - { subject_id, required_subject_id }
 * @param {Array} studentSubjects - { subject_id, status }
 * @param {{ maxUnits?: number, inferFromSequence?: boolean }} [options]
 */
export function generatePlan(
  allSubjects,
  prerequisites,
  studentSubjects,
  { maxUnits = 18, inferFromSequence = true } = {}
) {
  const statusMap = new Map(studentSubjects.map(ss => [ss.subject_id, ss.status]))

  const done = new Set(
    allSubjects
      .filter(s => DONE_STATUSES.has(statusMap.get(s.id)))
      .map(s => s.id)
  )

  const remaining = allSubjects.filter(s => !done.has(s.id))

  // subjectId -> [requiredSubjectIds] (only prereqs that are real subjects here)
  const validIds = new Set(allSubjects.map(s => s.id))
  const prereqMap = new Map()
  for (const p of prerequisites) {
    if (!validIds.has(p.subject_id) || !validIds.has(p.required_subject_id)) continue
    if (!prereqMap.has(p.subject_id)) prereqMap.set(p.subject_id, [])
    prereqMap.get(p.subject_id).push(p.required_subject_id)
  }

  // How many remaining subjects depend on each subject (priority: unlock more first).
  const dependents = new Map()
  for (const s of remaining) {
    for (const reqId of prereqMap.get(s.id) || []) {
      dependents.set(reqId, (dependents.get(reqId) || 0) + 1)
    }
  }

  const completed = new Set(done)
  const scheduled = new Set()
  const terms = []
  let guard = 0

  while (scheduled.size < remaining.length && guard++ < 50) {
    const unscheduled = remaining.filter(s => !scheduled.has(s.id))

    // For sequence inference: the earliest recommended term still outstanding.
    const minOutstandingIdx = inferFromSequence
      ? Math.min(...unscheduled.map(termIndex))
      : -Infinity

    const eligible = unscheduled.filter(s => {
      const prereqsOk = (prereqMap.get(s.id) || []).every(r => completed.has(r))
      if (!prereqsOk) return false
      // Don't jump ahead of an earlier, still-unfinished recommended semester.
      if (inferFromSequence && termIndex(s) > minOutstandingIdx) return false
      return true
    })

    if (eligible.length === 0) break // stuck: cyclic or unsatisfiable prereqs

    // Priority: unlocks more first, then recommended-sequence order, then heavier first.
    eligible.sort((a, b) => {
      const da = dependents.get(a.id) || 0
      const db = dependents.get(b.id) || 0
      if (db !== da) return db - da
      const ti = termIndex(a) - termIndex(b)
      if (ti !== 0) return ti
      return (b.units || 0) - (a.units || 0)
    })

    // Greedily pack this term up to the unit cap.
    const termSubjects = []
    let termUnits = 0
    for (const s of eligible) {
      const u = s.units || 0
      if (termUnits + u > maxUnits && termSubjects.length > 0) continue
      termSubjects.push(s)
      termUnits += u
    }

    for (const s of termSubjects) scheduled.add(s.id)
    for (const s of termSubjects) completed.add(s.id) // available for the next term

    terms.push({
      index: terms.length + 1,
      label: `Semester ${terms.length + 1}`,
      subjects: termSubjects,
      units: termUnits,
    })
  }

  const unscheduled = remaining.filter(s => !scheduled.has(s.id))
  const warnings = []
  if (unscheduled.length > 0) {
    warnings.push(
      `${unscheduled.length} subject(s) could not be scheduled — their prerequisites are missing, circular, or never satisfied. Check the prerequisite data for: ${unscheduled
        .map(s => s.code)
        .join(', ')}.`
    )
  }

  const totalRemainingUnits = remaining.reduce((sum, s) => sum + (s.units || 0), 0)

  return {
    terms,
    unscheduled,
    warnings,
    totalRemainingSubjects: remaining.length,
    totalRemainingUnits,
    termsToFinish: terms.length,
  }
}

/**
 * What happens to the plan if one of next term's subjects is failed.
 * Next term runs as planned, the failed subject goes back in the pool, and the rest is replanned.
 *
 * @returns {{ termsToFinish: number, extraTerms: number, delayed: Array<{ subject, from: number, to: number }> }}
 */
export function simulateFailure(allSubjects, prerequisites, studentSubjects, failedId, options) {
  const base = generatePlan(allSubjects, prerequisites, studentSubjects, options)
  const first = base.terms[0]?.subjects ?? []
  const firstIds = new Set(first.map(s => s.id))
  const after = [
    ...studentSubjects.filter(ss => !firstIds.has(ss.subject_id)),
    ...first.map(s => ({ subject_id: s.id, status: s.id === failedId ? 'failed' : 'passed' })),
  ]
  const rest = generatePlan(allSubjects, prerequisites, after, options)

  const termOf = new Map(base.terms.flatMap(t => t.subjects.map(s => [s.id, t.index])))
  const delayed = rest.terms.flatMap(t => t.subjects.map(subject => ({
    subject, from: termOf.get(subject.id), to: t.index + 1,
  }))).filter(d => d.from && d.to > d.from)

  const termsToFinish = 1 + rest.termsToFinish
  return { termsToFinish, extraTerms: termsToFinish - base.termsToFinish, delayed }
}

/** Plain-text version of a plan, for pasting into a chat with an adviser. */
export function planToText(plan) {
  return plan.terms.map(t =>
    [`${t.index === 1 ? 'Next term' : `Term ${t.index}`} (${t.units} units)`,
      ...t.subjects.map(s => `- ${s.code}: ${s.title} (${s.units}u)`)].join('\n')
  ).join('\n\n')
}
