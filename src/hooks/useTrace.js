import { useEffect, useMemo, useRef, useState } from 'react'
import { getChain } from '../lib/eligibility'
import { useCurriculum } from '../views/CurriculumContext'

/**
 * Traces what a subject needs and opens, however many steps away, while it is hovered or focused.
 * `pinned` keeps one subject traced. Spread `events(id)` on each tile. `trace` is null when nothing is traced.
 */
export function useTrace({ enabled, pinned = null }) {
  const { byId, prerequisites } = useCurriculum()
  const timer = useRef(0)
  const [hovered, setHovered] = useState(null)
  const id = (enabled && hovered) || pinned

  const trace = useMemo(() => {
    if (!byId.has(id)) return null
    const before = getChain(id, prerequisites, 'before'), after = getChain(id, prerequisites, 'after')
    const links = []
    for (const { required_subject_id: from, subject_id: to } of prerequisites) {
      const inside = side => (side.has(from) || from === id) && (side.has(to) || to === id)
      if (inside(before) || inside(after)) links.push({ from, to, direct: from === id || to === id })
    }
    return { id, code: byId.get(id).code, before, after, links, has: other => other === id || before.has(other) || after.has(other) }
  }, [id, prerequisites, byId])

  useEffect(() => () => clearTimeout(timer.current), [])
  const look = (next, wait) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHovered(next), wait)
  }
  const events = subjectId => (enabled ? {
    onPointerEnter: e => e.pointerType === 'mouse' && look(subjectId, 120),
    onPointerLeave: () => look(null, 80),
    onFocus: e => e.target.matches(':focus-visible') && look(subjectId, 0),
    onBlur: () => look(null, 0),
  } : {})

  return { trace, events, hovering: Boolean(enabled && hovered) }
}
