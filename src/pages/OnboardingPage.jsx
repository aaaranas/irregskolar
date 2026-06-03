import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'
import StudyPlanUpload from '../components/StudyPlanUpload'
import { Icon } from '../components/Icon'

export default function OnboardingPage({ userId, onComplete }) {
  const [programs,       setPrograms]       = useState([])
  const [programId,      setProgramId]      = useState('')
  const [studentNumber,  setStudentNumber]  = useState('')
  const [name,           setName]           = useState('')
  const [reason,         setReason]         = useState('shifted')
  const [loading,        setLoading]        = useState(false)
  const [error,          setError]          = useState('')
  const [showImport,     setShowImport]     = useState(false)

  const loadPrograms = useCallback(async () => {
    const { data } = await supabase.from('programs').select('id, code, name').order('name')
    setPrograms(data || [])
  }, [])

  useEffect(() => { loadPrograms() }, [loadPrograms])

  async function handleImported(newProgramId) {
    await loadPrograms()
    setProgramId(newProgramId)
    setShowImport(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase
      .from('students')
      .update({ program_id: programId, student_number: studentNumber, name, irregular_reason: reason })
      .eq('id', userId)

    if (error) { setError(error.message); setLoading(false); return }
    onComplete()
  }

  if (showImport) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card w-full max-w-3xl p-8 space-y-6 animate-fade-in-up">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Import a study plan</h1>
            <p className="text-slate-600 dark:text-slate-300 text-sm mt-1">
              Upload your program-of-study PDF. We'll read the subjects so you can review and save them.
            </p>
          </div>
          <StudyPlanUpload onSaved={handleImported} onCancel={() => setShowImport(false)} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card w-full max-w-md p-8 space-y-6 animate-fade-in-up">
        <div>
          <div className="flex items-center gap-2.5 text-xl font-bold text-brand-700 font-display tracking-tight">
            <span className="w-9 h-9 rounded-xl bg-brand-700 text-white grid place-items-center"><Icon name="cap" className="w-5 h-5" /></span>
            IrregSkolar
          </div>
          <p className="text-slate-600 dark:text-slate-300 text-sm mt-2">Let's set up your profile first.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Full name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Juan dela Cruz"
              required
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Student number</label>
            <input
              type="text"
              value={studentNumber}
              onChange={e => setStudentNumber(e.target.value)}
              placeholder="2021-12345"
              required
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Degree program</label>
            <select
              value={programId}
              onChange={e => setProgramId(e.target.value)}
              required
              className="input"
            >
              <option value="">Select your program</option>
              {programs.map(p => (
                <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="mt-2 text-xs text-brand-700 hover:text-brand-800 font-medium"
            >
              Don't see your program? Upload a study-plan PDF →
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Reason for being irregular</label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="input"
            >
              <option value="shifted">Shifted from another program</option>
              <option value="failed">Failed required subject(s)</option>
              <option value="loa">Leave of Absence (LOA)</option>
              <option value="returnee">Returnee</option>
              <option value="other">Other</option>
            </select>
          </div>

          {error && (
            <p className="text-red-600 text-xs bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Saving…' : 'Get started'}
          </button>
        </form>
      </div>
    </div>
  )
}