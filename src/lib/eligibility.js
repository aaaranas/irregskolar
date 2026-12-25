/**
 * eligibility.js
 * Core logic for computing which subjects a student can enroll in next,
 * based on their completed subjects and the prerequisite graph.
 */

/**
 * Returns subjects the student is currently eligible to enroll in.
 *
 * @param {Array} allSubjects      - All subjects in the program
 * @param {Array} prerequisites    - All prerequisite pairs { subject_id, required_subject_id }
 * @param {Array} studentSubjects  - Student's subject history { subject_id, status }
 * @returns {Array} Eligible subjects
 */
export function getEligibleSubjects(allSubjects, prerequisites, studentSubjects) {
  const passedIds = new Set(
    studentSubjects
      .filter(ss => ss.status === 'passed' || ss.status === 'waived')
      .map(ss => ss.subject_id)
  )

  const takenIds = new Set(
    studentSubjects
      .filter(ss => ['passed', 'enrolled', 'waived'].includes(ss.status))
      .map(ss => ss.subject_id)
  )

  // Build a map: subjectId -> [requiredSubjectIds]
  const prereqMap = {}
  for (const p of prerequisites) {
    if (!prereqMap[p.subject_id]) prereqMap[p.subject_id] = []
    prereqMap[p.subject_id].push(p.required_subject_id)
  }

  return allSubjects.filter(subject => {
    if (takenIds.has(subject.id)) return false          // already taken/enrolled
    const required = prereqMap[subject.id] || []
    return required.every(reqId => passedIds.has(reqId)) // all prereqs satisfied
  })
}

/**
 * Returns subjects directly blocked by the given subject not yet being passed.
 * Useful for "what will I unlock if I pass X?" feature.
 *
 * @param {string} subjectId      - The subject that's being evaluated
 * @param {Array}  prerequisites  - All prerequisite pairs
 * @param {Array}  allSubjects    - All subjects in the program
 * @param {Set}    passedIds      - Set of subject IDs the student has passed
 * @returns {Array} Blocked subjects
 */
export function getBlockedBy(subjectId, prerequisites, allSubjects, passedIds) {
  const blockedIds = prerequisites
    .filter(p => p.required_subject_id === subjectId)
    .map(p => p.subject_id)

  return allSubjects.filter(s => blockedIds.includes(s.id) && !passedIds.has(s.id))
}

/**
 * Summarises a student's progress as counts per status.
 * @returns {{ passed, failed, enrolled, waived, incomplete, untouched }}
 */
export function getProgressSummary(allSubjects, studentSubjects) {
  const counts = { passed: 0, failed: 0, enrolled: 0, waived: 0, incomplete: 0 }
  const statusMap = Object.fromEntries(studentSubjects.map(ss => [ss.subject_id, ss.status]))

  for (const s of allSubjects) {
    const status = statusMap[s.id]
    if (status && counts[status] !== undefined) counts[status]++
  }

  counts.untouched = allSubjects.length - Object.values(counts).reduce((a, b) => a + b, 0)
  return counts
}

/**
 * Everything connected to a subject in one direction, however many steps away.
 *
 * @param {string} subjectId
 * @param {Array}  prerequisites - pairs { subject_id, required_subject_id }
 * @param {'after'|'before'} direction - 'after' = subjects that wait on it, 'before' = what it needs
 * @returns {Set<string>} subject ids, not including the starting subject
 */
export function getChain(subjectId, prerequisites, direction) {
  const [from, to] = direction === 'after'
    ? ['required_subject_id', 'subject_id'] : ['subject_id', 'required_subject_id']
  const found = new Set()
  const queue = [subjectId]
  while (queue.length) {
    const id = queue.pop()
    for (const p of prerequisites) {
      if (p[from] === id && p[to] !== subjectId && !found.has(p[to])) { found.add(p[to]); queue.push(p[to]) }
    }
  }
  return found
}
