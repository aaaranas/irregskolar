import { useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useToast } from './Toast'
import { Icon } from './Icon'

/** Derive a short program code from a name, e.g. "BS Computer Science" -> "BSCS". */
function suggestCode(name) {
  if (!name) return ''
  const cleaned = name.replace(/Bachelor of Science in/i, 'BS')
  const words = cleaned.split(/\s+/).filter(Boolean)
  if (words.length <= 1) return cleaned.toUpperCase().slice(0, 10)
  return words.map(w => w[0]).join('').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10)
}

let _rowId = 0
const withId = row => ({ ...row, _id: ++_rowId })
const blankRow = () => withId({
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
  const toast = useToast()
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
      setRows(subjects.length ? subjects.map(withId) : [blankRow()])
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

      toast(`Imported ${cleanRows.length} subjects into ${programName.trim() || existingProgram?.name}`)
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
        <p>Choose the PDF of your program of study. You can check and fix every subject before saving.</p>
        <button type="button" onClick={() => fileRef.current?.click()} disabled={parsing}
          className="w-full border-2 border-dashed border-muted/60 rounded-board py-14 grid justify-items-center gap-3 hover:border-route hover:bg-route/5 transition-colors">
          <Icon name="upload" className="w-8 h-8 text-route" />
          <span className="font-bold text-lg">{parsing ? 'Reading your PDF…' : 'Choose a PDF'}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFile}
          className="hidden"
        />
        {error && <p role="alert" className="font-bold text-failed">{error}</p>}
        {onCancel && (
          <button onClick={onCancel} className="btn-plain">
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
        <h2 className="subtitle">Check what we read</h2>
        <p className="text-muted mt-1">
          {rows.length} subject{rows.length !== 1 ? 's' : ''}, {totalUnits} units. Fix anything that looks off, then save.
          Separate prerequisites with commas.
        </p>
      </div>

      {warnings.map((w, i) => (
        <p key={i} className="font-bold text-incomplete">
          {w}
        </p>
      ))}

      {existingProgram ? (
        <p className="text-muted">
          Adding these subjects to <span className="font-bold text-ink">{existingProgram.name}</span>.
        </p>
      ) : (
        <div className="grid sm:grid-cols-[2fr_1fr] gap-3">
          <div>
            <label htmlFor="program-name" className="block font-bold mb-1">Program name</label>
            <input
              id="program-name"
              value={programName}
              onChange={e => setProgramName(e.target.value)}
              placeholder="Bachelor of Science in Computer Science"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="program-code" className="block font-bold mb-1">Short code</label>
            <input
              id="program-code"
              value={programCode}
              onChange={e => setProgramCode(e.target.value)}
              placeholder="BSCS"
              className="field"
            />
          </div>
        </div>
      )}

      <div className="border border-line rounded-board overflow-hidden">
        <div className="overflow-x-auto max-h-[55vh] overflow-y-auto">
          <table className="w-full">
            <thead className="bg-sunken sticky top-0 z-10">
              <tr className="text-left">
                <th className="px-2 py-2 font-bold">Code</th>
                <th className="px-2 py-2 font-bold">Title</th>
                <th className="px-2 py-2 font-bold w-16">Units</th>
                <th className="px-2 py-2 font-bold w-14">Yr</th>
                <th className="px-2 py-2 font-bold w-14">Sem</th>
                <th className="px-2 py-2 font-bold">Prereqs</th>
                <th className="px-2 py-2 w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r._id} className="border-t border-line">
                  <td className="px-1 py-1">
                    <input
                      aria-label="Code"
                      value={r.code}
                      onChange={e => updateRow(i, { code: e.target.value })}
                      className="field px-2 py-1.5 w-24"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      aria-label="Title"
                      value={r.title}
                      onChange={e => updateRow(i, { title: e.target.value })}
                      className="field px-2 py-1.5 w-full min-w-[10rem]"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      min="0"
                      aria-label="Units"
                      value={r.units}
                      onChange={e => updateRow(i, { units: e.target.value })}
                      className="field px-2 py-1.5 w-14"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      min="1"
                      max="5"
                      aria-label="Year"
                      value={r.year_level ?? ''}
                      onChange={e => updateRow(i, { year_level: e.target.value })}
                      className="field px-2 py-1.5 w-12"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      min="1"
                      max="3"
                      aria-label="Semester"
                      value={r.semester ?? ''}
                      onChange={e => updateRow(i, { semester: e.target.value })}
                      className="field px-2 py-1.5 w-12"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      aria-label="Prerequisites"
                      defaultValue={(r.prereqCodes || []).join(', ')}
                      onBlur={e =>
                        updateRow(i, {
                          prereqCodes: e.target.value
                            .split(',')
                            .map(s => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="e.g. CS 11"
                      className="field px-2 py-1.5 w-full min-w-[8rem]"
                    />
                  </td>
                  <td className="px-1 py-1 text-center">
                    <button
                      onClick={() => removeRow(i)}
                      className="w-8 h-8 grid place-items-center rounded text-muted hover:text-failed hover:bg-sunken"
                      aria-label={`Remove ${r.code || 'row'}`}
                    >
                      <Icon name="x" className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={addRow}
          className="w-full font-bold text-route hover:bg-sunken py-3 border-t border-line"
        >
          Add a subject
        </button>
      </div>

      {error && <p role="alert" className="font-bold text-failed">{error}</p>}

      <div className="flex gap-3">
        <button onClick={handleSave} disabled={step === 'saving'} className="btn-main flex-1">
          {step === 'saving' ? 'Saving…' : `Save ${rows.length} subjects`}
        </button>
        <button
          onClick={() => { setStep('upload'); setRows([]); setError(''); setWarnings([]) }}
          disabled={step === 'saving'}
          className="btn-plain"
        >
          Choose another PDF
        </button>
      </div>
    </div>
  )
}
