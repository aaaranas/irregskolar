import { useMemo, useState } from 'react'
import ReactFlow, { Controls, Handle, Position } from 'reactflow'
import 'reactflow/dist/style.css'
import { StatusMark } from '../components/StatusMark'
import { getChain } from '../lib/eligibility'
import { cssColor, termShort } from '../lib/status'
import { useCurriculum } from './CurriculumContext'

const COL = 205, ROW = 62

function SubjectNode({ data }) {
  return (
    <div style={{ borderColor: data.dim ? 'rgb(var(--line))' : cssColor(data.status), opacity: data.dim ? 0.3 : 1 }}
      className={`w-[158px] h-[48px] px-2 flex items-center gap-2 text-lg rounded border-2 text-ink transition-opacity ${data.status === 'eligible' ? 'bg-mark !text-on-mark' : 'bg-surface'} ${data.focus ? 'ring-4 ring-pen/50' : ''}`}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <StatusMark status={data.status} size={20} />
      <strong className="whitespace-nowrap [font-stretch:75%]">{data.code}</strong>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  )
}
const TermNode = ({ data }) => <div className="w-[158px] font-form text-4xl text-print">{data.label}</div>
const nodeTypes = { subject: SubjectNode, term: TermNode }

/** Terms run left to right. Within a term, subjects sit near the prerequisites they come from. */
function layout(terms, prerequisites) {
  const row = new Map()
  const linked = new Set(prerequisites.flatMap(p => [p.subject_id, p.required_subject_id]))
  const positions = new Map()
  terms.forEach((t, col) => {
    const pull = s => {
      const rows = prerequisites.filter(p => p.subject_id === s.id && row.has(p.required_subject_id)).map(p => row.get(p.required_subject_id))
      return rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : linked.has(s.id) ? 50 : 100
    }
    ;[...t.subjects].map(s => [pull(s), s]).sort((a, b) => a[0] - b[0]).forEach(([, s], i) => {
      row.set(s.id, i)
      positions.set(s.id, { x: col * COL, y: 64 + i * ROW })
    })
  })
  return positions
}

export default function MapView({ initialFocus = null, go }) {
  const { terms, allSubjects, prerequisites, statusOf, byId, openSubject } = useCurriculum()
  const [focus, setFocus] = useState(initialFocus)
  const positions = useMemo(() => layout(terms, prerequisites), [terms, prerequisites])
  const before = useMemo(() => (focus ? getChain(focus, prerequisites, 'before') : null), [focus, prerequisites])
  const after = useMemo(() => (focus ? getChain(focus, prerequisites, 'after') : null), [focus, prerequisites])
  const lit = id => !focus || id === focus || before.has(id) || after.has(id)

  const nodes = [
    ...terms.map((t, i) => ({ id: `term-${t.key}`, type: 'term', position: { x: i * COL, y: 0 }, data: { label: termShort(t.year, t.semester) }, selectable: false, focusable: false })),
    ...allSubjects.map(s => ({ id: s.id, type: 'subject', position: positions.get(s.id), ariaLabel: s.code, data: { code: s.code, status: statusOf(s.id), dim: !lit(s.id), focus: s.id === focus } })),
  ]
  const edges = prerequisites.filter(p => byId.has(p.subject_id) && byId.has(p.required_subject_id)).map(p => {
    const a = p.required_subject_id, b = p.subject_id
    const inChain = focus && ((a === focus || after.has(a)) && after.has(b) || (b === focus || before.has(b)) && before.has(a))
    const done = statusOf(a) === 'passed' || statusOf(a) === 'waived'
    return {
      id: `${a}-${b}`, source: a, target: b, type: 'default',
      style: { stroke: inChain ? 'rgb(var(--pen))' : done ? 'rgb(var(--passed))' : 'rgb(var(--muted))', strokeWidth: inChain ? 5 : 2.5, opacity: focus && !inChain ? 0.1 : inChain ? 1 : 0.6 },
    }
  })
  const subject = focus && byId.get(focus)

  return (
    <div>
      <button onClick={() => go('checklist')} className="link">Back to checklist</button>
      <h1 className="title mt-3">How subjects connect</h1>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2 mb-5 min-h-[2.6rem]" aria-live="polite">
        {subject ? <>
          <p className=""><strong>{subject.code}</strong> needs {before.size} and holds up {after.size}.</p>
          <button className="link" onClick={() => openSubject(focus)}>Open details</button>
          <button className="link" onClick={() => setFocus(null)}>Show everything</button>
        </> : <p>Pick a subject to trace what it needs and what it holds up.</p>}
      </div>
      <div className="panel overflow-hidden h-[calc(100vh-17rem)] min-h-[26rem]">
        <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.03, minZoom: 0.55 }} minZoom={0.25} maxZoom={1.6}
          nodesDraggable={false} nodesConnectable={false} edgesFocusable={false}
          onNodeClick={(_, n) => n.type === 'subject' && setFocus(f => (f === n.id ? null : n.id))} onPaneClick={() => setFocus(null)}>
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>
    </div>
  )
}
