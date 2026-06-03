import { useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

/** Derive a short program code from a name, e.g. "BS Computer Science" -> "BSCS". */
function suggestCode(name) {
  if (!name) return ''
  const cleaned = name.replace(/Bachelor of Science in/i, 'BS')
  const words = cleaned.split(/\s+/).filter(Boolean)
  if (words.length <= 1) return cleaned.toUpperCase().slice(0, 10)
  return words.map(w => w[0]).join('').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10)
}

const blankRow = () => ({
  code: '', title: '', units: 3, year_level: 1, semester: 1, prereqCodes: [],
})

/**
 * Upload a study-plan PDF, review/edit the auto-parsed subjects, then save the
 * subjects (+ prerequisites) to Supabase.
 *
 * If `existingProgram` is given, subjects are added to that program. Otherwise a
 * brand-new program is created from the name/code fields in the review step.
 *
 * @param {{
 *   onSaved: (programId: string) => void,
 *   onCancel?: () => void,
 *   existingProgram?: { id: string, name: string, code: string } | null,
 * }} props
 */
export default function StudyPlanUpload({ onSaved, onCancel, existingProgram = null }) {
  const fileRef = useRef(null)
  const [step, setStep] = useState('upload') // 'upload' | 'review' | 'saving'
  const [parsing, setParsing] = useState(false)
  const [error, setError] = useState('')
  const [warnings, setWarnings] = useState([])

  const [programName, setProgramName] = useState('')
  const [programCode, setProgramCode] = useState('')
  const [rows, setRows] = useState([])

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setParsing(true)
    try {
      // Lazy-load pdf.js (~700 kB) only when a file is actually uploaded.
      const { parseStudyPlanPdf } = await import('../lib/pdfParser')
      const { programName: name, subjects, warnings } = await parseStudyPlanPdf(file)
      setProgramName(existingProgram?.name || name)
      setProgramCode(existingProgram?.code || suggestCode(name))
      setRows(subjects.length ? subjects : [blankRow()])
      setWarnings(warnings)
      setStep('review')
    } catch (err) {
      console.error('PDF parse error:', err)
      setError('Could not read that PDF: ' + (err.message || 'unknown error'))
    } finally {
      setParsing(false)
    }
  }

  function updateRow(i, patch) {
    setRows(rs => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }
  function removeRow(i) {
    setRows(rs => rs.filter((_, idx) => idx !== i))
  }
  function addRow() {
    setRows(rs => [...rs, blankRow()])
  }

  async function handleSave() {
    setError('')
    const cleanRows = rows
      .map(r => ({
        ...r,
        code: r.code.trim(),
        title: r.title.trim(),
        units: Number(r.units) || 0,
        year_level: Number(r.year_level) || null,
        semester: Number(r.semester) || null,
      }))
      .filter(r => r.code && r.title)

    if (!existingProgram && !programName.trim()) return setError('Please give the program a name.')
    if (!existingProgram && !programCode.trim()) return setError('Please give the program a short code (e.g. BSCS).')
    if (cleanRows.length === 0) return setError('Add at least one subject before saving.')

    const codes = cleanRows.map(r => r.code.toLowerCase())
    if (new Set(codes).size !== codes.length) {
      return setError('Two or more subjects share the same code. Codes must be unique.')
    }

    setStep('saving')
    try {
      const totalUnits = cleanRows.reduce((sum, r) => sum + r.units, 0)

      // 1. Create the program (or reuse the existing one we're importing into).
      let programId
      if (existingProgram) {
        programId = existingProgram.id
        await supabase.from('programs').update({ total_units: totalUnits }).eq('id', programId)
      } else {
        const { data: program, error: e1 } = await supabase
          .from('programs')
          .insert({ code: programCode.trim(), name: programName.trim(), total_units: totalUnits })
          .select('id')
          .single()
        if (e1) throw e1
        programId = program.id
      }

      // 2. Insert all subjects.
      const { data: inserted, error: e2 } = await supabase
        .from('subjects')
        .insert(
          cleanRows.map(r => ({
            program_id: programId,
            code: r.code,
            title: r.title,
            units: r.units,
            year_level: r.year_level,
            semester: r.semester,
          }))
        )
        .select('id, code')
      if (e2) throw e2

      // 3. Resolve prerequisite codes -> ids and insert the pairs.
      const idByCode = new Map(inserted.map(s => [s.code.toLowerCase(), s.id]))
      const prereqRows = []
      for (const r of cleanRows) {
        const subjectId = idByCode.get(r.code.toLowerCase())
        for (const pc of r.prereqCodes || []) {
          const reqId = idByCode.get(String(pc).toLowerCase().trim())
          if (reqId && reqId !== subjectId) {
            prereqRows.push({ subject_id: subjectId, required_subject_id: reqId })
          }
        }
      }
      if (prereqRows.length > 0) {
        const { error: e3 } = await supabase.from('prerequisites').insert(prereqRows)
        if (e3) throw e3
      }

      onSaved(programId)
    } catch (err) {
      console.error('Save study plan error:', err)
      setError(err.message || 'Failed to save the study plan.')
      setStep('review')
    }
  }

  // ---- Upload step ----
  if (step === 'upload') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={parsing}
          className="w-full border-2 border-dashed border-gray-300 rounded-xl py-10 text-center hover:border-green-500 hover:bg-green-50 transition-colors disabled:opacity-60"
        >
          <p className="text-sm font-medium text-gray-700">
            {parsing ? 'Reading your PDF…' : 'Upload your study-plan PDF'}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Your program-of-study / curriculum sheet. We'll read it and let you review before saving.
          </p>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFile}
          className="hidden"
        />
        {error && <p className="text-red-600 text-xs">{error}</p>}
        {onCancel && (
          <button onClick={onCancel} className="w-full text-xs text-gray-500 hover:text-gray-700">
            Cancel
          </button>
        )}
      </div>
    )
  }

  // ---- Review / save step ----
  const totalUnits = rows.reduce((sum, r) => sum + (Number(r.units) || 0), 0)
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-gray-800">Review the parsed study plan</h2>
        <p className="text-xs text-gray-500 mt-1">
          We read {rows.length} subject{rows.length !== 1 ? 's' : ''} ({totalUnits} units). Fix anything
          that looks off, then save. Prereqs are comma-separated subject codes.
        </p>
      </div>

      {warnings.map((w, i) => (
        <p key={i} className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          ⚠️ {w}
        </p>
      ))}

      {existingProgram ? (
        <p className="text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          Adding these subjects to <span className="font-medium text-gray-800">{existingProgram.name}</span>.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Program name</label>
            <input
              value={programName}
              onChange={e => setProgramName(e.target.value)}
              placeholder="Bachelor of Science in Computer Science"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Short code</label>
            <input
              value={programCode}
              onChange={e => setProgramCode(e.target.value)}
              placeholder="BSCS"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>
      )}

      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr className="text-left text-xs text-gray-500">
                <th className="px-2 py-2 font-medium">Code</th>
                <th className="px-2 py-2 font-medium">Title</th>
                <th className="px-2 py-2 font-medium w-16">Units</th>
                <th className="px-2 py-2 font-medium w-14">Yr</th>
                <th className="px-2 py-2 font-medium w-14">Sem</th>
                <th className="px-2 py-2 font-medium">Prereqs</th>
                <th className="px-2 py-2 w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-gray-100">
                  <td className="px-1 py-1">
                    <input
                      value={r.code}
                      onChange={e => updateRow(i, { code: e.target.value })}
                      className="w-24 border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      value={r.title}
                      onChange={e => updateRow(i, { title: e.target.value })}
                      className="w-full min-w-[10rem] border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      min="0"
                      value={r.units}
                      onChange={e => updateRow(i, { units: e.target.value })}
                      className="w-14 border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={r.year_level ?? ''}
                      onChange={e => updateRow(i, { year_level: e.target.value })}
                      className="w-12 border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      min="1"
                      max="3"
                      value={r.semester ?? ''}
                      onChange={e => updateRow(i, { semester: e.target.value })}
                      className="w-12 border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      value={(r.prereqCodes || []).join(', ')}
                      onChange={e =>
                        updateRow(i, {
                          prereqCodes: e.target.value
                            .split(',')
                            .map(s => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="e.g. CS 11"
                      className="w-full min-w-[8rem] border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
                  </td>
                  <td className="px-1 py-1 text-center">
                    <button
                      onClick={() => removeRow(i)}
                      className="text-gray-300 hover:text-red-500 text-sm"
                      title="Remove row"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={addRow}
          className="w-full text-xs text-green-700 hover:bg-green-50 py-2 border-t border-gray-100"
        >
          + Add subject
        </button>
      </div>

      {error && <p className="text-red-600 text-xs">{error}</p>}

      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={step === 'saving'}
          className="flex-1 bg-green-700 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-green-800 disabled:opacity-50 transition-colors"
        >
          {step === 'saving' ? 'Saving…' : `Save study plan (${rows.length} subjects)`}
        </button>
        <button
          onClick={() => { setStep('upload'); setRows([]); setError(''); setWarnings([]) }}
          disabled={step === 'saving'}
          className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
        >
          Re-upload
        </button>
      </div>
    </div>
  )
}
