import ReactFlow, { Background, Controls, MiniMap } from 'reactflow'
import 'reactflow/dist/style.css'

const STATUS_COLOR = {
  passed:     '#16a34a',
  failed:     '#dc2626',
  enrolled:   '#2563eb',
  waived:     '#9333ea',
  incomplete: '#d97706',
  eligible:   '#f59e0b',
  locked:     '#9ca3af',
}

/**
 * Lays subjects in a grid by year_level × semester.
 * Color-codes nodes by the student's status for each subject.
 *
 * @param {{ subjects, prerequisites, statusMap }}
 *   statusMap: { [subjectId]: { status, grade } }
 */
export function CurriculumGraph({ subjects, prerequisites, statusMap }) {
  // Track column positions within each (year, sem) cell
  const cellCount = {}

  const nodes = subjects.map(s => {
    const cellKey = `${s.year_level}-${s.semester}`
    cellCount[cellKey] = (cellCount[cellKey] || 0) + 1
    const col = cellCount[cellKey] - 1

    const record = statusMap?.[s.id]
    const status = record?.status ?? 'locked'

    return {
      id: s.id,
      position: {
        x: ((s.semester ?? 1) - 1) * 300 + col * 5,
        y: ((s.year_level ?? 1) - 1) * 140 + col * 20,
      },
      data: { label: `${s.code}\n${s.title}` },
      style: {
        background: STATUS_COLOR[status],
        color: '#fff',
        borderRadius: 8,
        fontSize: 11,
        width: 148,
        padding: '6px 8px',
        textAlign: 'center',
        whiteSpace: 'pre-wrap',
        lineHeight: 1.4,
        border: 'none',
      },
    }
  })

  const edges = prerequisites.map(p => ({
    id: `${p.required_subject_id}→${p.subject_id}`,
    source: p.required_subject_id,
    target: p.subject_id,
    animated: statusMap?.[p.required_subject_id]?.status === 'passed',
    style: { stroke: '#6b7280', strokeWidth: 1.5 },
  }))

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden bg-white/40 dark:bg-slate-900/40" style={{ height: 500 }}>
      <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.2 }}>
        <Background color="#e5e7eb" gap={20} />
        <Controls />
        <MiniMap
          nodeColor={n => n.style?.background ?? '#9ca3af'}
          nodeStrokeWidth={0}
          maskColor="rgba(255,255,255,0.6)"
        />
      </ReactFlow>
    </div>
  )
}
