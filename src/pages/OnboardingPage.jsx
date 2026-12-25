import { useState, useEffect, useCallback } from 'react'
import { motion } from 'motion/react'
import { supabase } from '../lib/supabaseClient'
import StudyPlanUpload from '../components/StudyPlanUpload'
import { Brand } from '../components/Brand'
import { Jeepney } from '../components/Jeepney'

const REASONS = [
  ['shifted', 'Shifted from another program'],
  ['failed', 'Failed a required subject'],
  ['loa', 'Took a leave of absence'],
  ['returnee', 'Returning student'],
  ['other', 'Something else'],
]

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
    const { data, error } = await supabase.from('programs').select('id, code, name').order('name')
    if (error) setError(`Couldn't load the program list: ${error.message}`)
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
      <div className="min-h-screen p-4 sm:p-10">
        <div className="panel max-w-4xl mx-auto p-5 sm:p-8 space-y-6">
          <h1 className="title">Import a study plan</h1>
          <StudyPlanUpload onSaved={handleImported} onCancel={() => setShowImport(false)} />
        </div>
      </div>
    )
  }

  const program = programs.find(p => p.id === programId)
  const firstName = name.trim().split(/\s+/)[0]

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <main className="p-6 sm:p-10">
        <Brand />
        <div className="max-w-md mx-auto py-10">
          <h1 className="title">Paint your sign</h1>
          <p className="text-muted mt-2">This tells us which curriculum to load.</p>
          <form onSubmit={handleSubmit} className="space-y-5 mt-7">
            <div>
              <label htmlFor="name" className="block font-bold mb-1.5">Full name</label>
              <input id="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Juan dela Cruz" required className="field" />
            </div>
            <div>
              <label htmlFor="student-number" className="block font-bold mb-1.5">Student number</label>
              <input id="student-number" value={studentNumber} onChange={e => setStudentNumber(e.target.value)} placeholder="2021-12345" required className="field" />
            </div>
            <div>
              <label htmlFor="program" className="block font-bold mb-1.5">Degree program</label>
              <select id="program" value={programId} onChange={e => setProgramId(e.target.value)} required className="field">
                <option value="">Select your program</option>
                {programs.map(p => <option key={p.id} value={p.id}>{p.code}: {p.name}</option>)}
              </select>
              <p className="mt-2 text-muted">Not listed? <button type="button" onClick={() => setShowImport(true)} className="link">Upload its study plan</button></p>
            </div>
            <div>
              <label htmlFor="reason" className="block font-bold mb-1.5">Why you're irregular</label>
              <select id="reason" value={reason} onChange={e => setReason(e.target.value)} className="field">
                {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            {error && <p role="alert" className="font-bold text-failed">{error}</p>}
            <button type="submit" disabled={loading} className="btn-main w-full py-3.5">{loading ? 'Saving…' : 'Save and continue'}</button>
          </form>
        </div>
      </main>

      <aside className="hidden lg:flex bg-night flex-col justify-end overflow-hidden" aria-hidden="true">
        <div className="px-10 pb-10">
          <motion.div key={program?.code ?? 'none'} initial={{ rotateX: 70, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }}
            style={{ transformPerspective: 700, transformOrigin: 'top' }} className="board px-8 py-9 text-center max-w-lg mx-auto">
            <p className="font-sign text-6xl leading-none break-words">{program?.code ?? '?'}</p>
            <p className="font-bold text-lg mt-3">{program?.name ?? 'Pick your program'}</p>
          </motion.div>
        </div>
        <div className="w-[85%] max-w-xl mx-auto -mb-3"><Jeepney sign={(firstName || 'IRREG').slice(0, 11).toUpperCase()} moving={Boolean(program)} /></div>
        <div className="h-20 bg-[#141a3a]" />
      </aside>
    </div>
  )
}
