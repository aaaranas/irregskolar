import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'
import StudyPlanUpload from '../components/StudyPlanUpload'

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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 w-full max-w-3xl p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-green-700">Import a study plan</h1>
            <p className="text-gray-500 text-sm mt-1">
              Upload your program-of-study PDF. We'll read the subjects so you can review and save them.
            </p>
          </div>
          <StudyPlanUpload onSaved={handleImported} onCancel={() => setShowImport(false)} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 w-full max-w-md p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-green-700">IrregSkolar</h1>
          <p className="text-gray-500 text-sm mt-1">Let's set up your profile first.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Juan dela Cruz"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Student number</label>
            <input
              type="text"
              value={studentNumber}
              onChange={e => setStudentNumber(e.target.value)}
              placeholder="2021-12345"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Degree program</label>
            <select
              value={programId}
              onChange={e => setProgramId(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">Select your program</option>
              {programs.map(p => (
                <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="mt-2 text-xs text-green-700 hover:text-green-800 font-medium"
            >
              Don't see your program? Upload a study-plan PDF →
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason for being irregular</label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="shifted">Shifted from another program</option>
              <option value="failed">Failed required subject(s)</option>
              <option value="loa">Leave of Absence (LOA)</option>
              <option value="returnee">Returnee</option>
              <option value="other">Other</option>
            </select>
          </div>

          {error && <p className="text-red-600 text-xs">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-green-800 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Saving…' : 'Get started'}
          </button>
        </form>
      </div>
    </div>
  )
}