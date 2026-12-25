import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '../hooks/useAuth'
import { useStudentCurriculum } from '../hooks/useStudentCurriculum'
import { useToast } from '../components/Toast'
import { Brand } from '../components/Brand'
import { Icon } from '../components/Icon'
import { PaperLoader } from '../components/Stamp'
import { ThemeToggle } from '../components/ThemeToggle'
import { SubjectSheet } from '../components/SubjectSheet'
import { SubjectSearch } from '../components/SubjectSearch'
import StudyPlanUpload from '../components/StudyPlanUpload'
import { CurriculumContext } from '../views/CurriculumContext'
import { ChecklistView } from '../views/ChecklistView'
import { AvailableView } from '../views/AvailableView'
import { SubjectsView } from '../views/SubjectsView'
import { PlanView } from '../views/PlanView'
import { GradesView } from '../views/GradesView'
import { getChain, getEligibleSubjects } from '../lib/eligibility'
import { generatePlan } from '../lib/planner'
import { isDone } from '../lib/status'

const MapView = lazy(() => import('../views/MapView'))

const NAV = [
  { key: 'checklist', label: 'Checklist', icon: 'check' },
  { key: 'available', label: 'Available', icon: 'unlock' },
  { key: 'subjects',  label: 'Subjects',  icon: 'list' },
  { key: 'plan',      label: 'Plan',      icon: 'layers' },
  { key: 'map',       label: 'Map',       icon: 'map' },
  { key: 'grades',    label: 'Grades',    icon: 'calculator' },
]
const viewFromHash = () => {
  const key = window.location.hash.slice(1)
  return NAV.some(n => n.key === key) ? key : null
}
const sum = subjects => subjects.reduce((total, s) => total + (s.units || 0), 0)

export default function Dashboard() {
  const { student, signOut } = useAuth()
  const toast = useToast()
  const data = useStudentCurriculum(student?.id, student?.program_id)
  const { allSubjects, prerequisites, studentSubjects, eligible, progress, loading, error, updateSubjectStatus, setManyStatuses, refresh } = data

  const [view, setView] = useState(() => viewFromHash() ?? 'checklist')
  const [focusTerm, setFocusTerm] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [searching, setSearching] = useState(false)
  const [importing, setImporting] = useState(false)

  const go = useCallback((key, { term = null } = {}) => {
    setView(key); setFocusTerm(term)
    if (window.location.hash.slice(1) !== key) window.history.pushState(null, '', `#${key}`)
    if (!term) window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const onPop = () => { setView(viewFromHash() ?? 'checklist'); setFocusTerm(null) }
    const onKey = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpenId(null); setSearching(true) } }
    window.addEventListener('popstate', onPop)
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('keydown', onKey) }
  }, [])

  const curriculum = useMemo(() => {
    const byId = new Map(allSubjects.map(s => [s.id, s]))
    const records = Object.fromEntries(studentSubjects.map(r => [r.subject_id, r]))
    const open = new Set(eligible.map(s => s.id))
    const statusOf = id => records[id]?.status ?? (open.has(id) ? 'eligible' : 'locked')
    const direct = (id, from, to) => prerequisites.filter(p => p[from] === id).map(p => byId.get(p[to])).filter(Boolean)

    const waitCounts = new Map(allSubjects.map(s => [s.id,
      [...getChain(s.id, prerequisites, 'after')].filter(id => byId.has(id) && !isDone(records[id]?.status)).length]))
    const waiting = id => waitCounts.get(id) ?? 0

    const groups = new Map()
    for (const s of allSubjects) {
      const key = `${s.year_level ?? 9}-${s.semester ?? 9}`
      if (!groups.has(key)) groups.set(key, { key, year: s.year_level, semester: s.semester, subjects: [] })
      groups.get(key).subjects.push(s)
    }

    const totalUnits = sum(allSubjects)
    const doneUnits = sum(allSubjects.filter(s => isDone(records[s.id]?.status)))
    const hasPrereqs = prerequisites.some(p => byId.has(p.subject_id))
    return {
      allSubjects, prerequisites, studentSubjects, progress, byId, records, statusOf, waiting, hasPrereqs,
      needs: id => direct(id, 'subject_id', 'required_subject_id'),
      opens: id => direct(id, 'required_subject_id', 'subject_id'),
      terms: [...groups.values()].sort((a, b) => a.key.localeCompare(b.key)),
      ranked: [...eligible].sort((a, b) => waiting(b.id) - waiting(a.id) || (a.year_level ?? 9) - (b.year_level ?? 9) || a.code.localeCompare(b.code)),
      totalUnits, doneUnits, remainingUnits: totalUnits - doneUnits,
      plan: generatePlan(allSubjects, prerequisites, studentSubjects, { inferFromSequence: !hasPrereqs }),
    }
  }, [allSubjects, prerequisites, studentSubjects, eligible, progress])

  async function changeStatus(id, status, grade) {
    const code = curriculum.byId.get(id).code
    const { error } = await updateSubjectStatus(id, status, grade)
    if (error) return toast(`${code} wasn't saved: ${error.message}`, 'error')
    if (!isDone(status) || isDone(curriculum.records[id]?.status)) return
    const was = new Set(eligible.map(s => s.id))
    const after = [...studentSubjects.filter(r => r.subject_id !== id), { subject_id: id, status }]
    const opened = getEligibleSubjects(allSubjects, prerequisites, after).filter(s => !was.has(s.id))
    if (opened.length) toast(`${code} done. That opens ${opened.map(s => s.code).join(', ')}.`)
  }

  async function setMany(ids, status, label) {
    const { error } = await setManyStatuses(ids, status)
    toast(error ? `${label} wasn't saved: ${error.message}` : status ? `${label}: ${ids.length} marked passed.` : `${label} cleared.`, error ? 'error' : 'success')
  }

  async function enrollMany(ids) {
    const { error } = await setManyStatuses(ids, 'enrolled')
    toast(error ? `Your load wasn't saved: ${error.message}` : `${ids.length} subject${ids.length !== 1 ? 's' : ''} marked enrolled.`, error ? 'error' : 'success')
    return !error
  }

  if (loading) return <PaperLoader>Loading your curriculum…</PaperLoader>
  if (error) {
    return (
      <div className="min-h-screen grid place-content-center gap-4 p-6 max-w-lg mx-auto">
        <h1 className="title">Couldn't load your curriculum</h1>
        <p className="text-muted">{error}</p>
        <button onClick={refresh} className="btn-main justify-self-start">Try again</button>
      </div>
    )
  }

  const existingProgram = { id: student.program_id, name: student.programs?.name, code: student.programs?.code }
  const empty = allSubjects.length === 0
  const context = { ...curriculum, changeStatus, setMany, enrollMany, openSubject: setOpenId }

  return (
    <CurriculumContext.Provider value={context}>
      <header className="no-print sticky top-0 z-40 bg-folder border-b border-line">
        <div className="max-w-page mx-auto px-4 sm:px-8 flex items-center gap-6 h-16">
          <Brand className="!text-xl sm:!text-2xl" />
          <nav aria-label="Main" className="hidden lg:flex self-end ml-4 gap-1">
            {NAV.map(n => (
              <button key={n.key} onClick={() => { setImporting(false); go(n.key) }} aria-current={view === n.key ? 'page' : undefined}
                className={`relative px-4 h-11 font-bold transition-colors ${view === n.key ? '' : 'text-muted hover:text-ink'}`}>
                {view === n.key && <motion.span layoutId="nav-mark" className="absolute inset-x-0 top-0 -bottom-px bg-ground border border-b-0 border-line rounded-t-lg" />}
                <span className="relative">{n.label}</span>
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 text-muted">
            {!empty && <button onClick={() => setSearching(true)} aria-label="Find a subject" title="Find a subject (Ctrl K)" className="p-2.5 rounded hover:text-ink hover:bg-sunken"><Icon name="search" /></button>}
            <button onClick={() => setImporting(true)} aria-label="Import a study plan" title="Import a study plan" className="p-2.5 rounded hover:text-ink hover:bg-sunken"><Icon name="upload" /></button>
            <ThemeToggle className="p-2.5 rounded hover:text-ink hover:bg-sunken" />
            <button onClick={signOut} aria-label="Sign out" title="Sign out" className="p-2.5 rounded hover:text-ink hover:bg-sunken"><Icon name="logout" /></button>
          </div>
        </div>
      </header>

      <main className="max-w-page mx-auto px-4 sm:px-8 pt-8 sm:pt-10 pb-28 lg:pb-16">
        {importing ? (
          <div className="panel max-w-4xl mx-auto p-5 sm:p-8 space-y-6">
            <h1 className="title">Import a study plan</h1>
            <StudyPlanUpload existingProgram={existingProgram} onSaved={async () => { setImporting(false); await refresh() }} onCancel={() => setImporting(false)} />
          </div>
        ) : empty && view !== 'grades' ? (
          <div className="max-w-xl mx-auto text-center py-10">
            <div aria-hidden="true" className="copies panel w-40 h-48 mx-auto mb-12 -rotate-3 divide-y divide-line">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="h-8 px-3 flex items-center"><span className="w-3.5 h-3.5 border border-muted" /></div>)}</div>
            <h1 className="title">No checklist yet</h1>
            <p className="text-lg mt-3">Upload the study-plan PDF for {existingProgram.name ?? 'your program'}. You can check every subject before anything is saved.</p>
            <button onClick={() => setImporting(true)} className="btn-main mt-6">Upload study plan</button>
          </div>
        ) : (
          <motion.div key={view} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
            {view === 'checklist' && <ChecklistView student={student} go={go} />}
            {view === 'available' && <AvailableView />}
            {view === 'subjects' && <SubjectsView focusTerm={focusTerm} />}
            {view === 'plan' && <PlanView />}
            {view === 'map' && <Suspense fallback={<p className="text-muted">Loading the map…</p>}><MapView /></Suspense>}
            {view === 'grades' && <GradesView />}
          </motion.div>
        )}
      </main>

      <nav aria-label="Main" className="no-print lg:hidden fixed z-40 bottom-0 inset-x-0 h-[4.2rem] bg-surface border-t border-line grid grid-cols-6">
        {NAV.map(n => (
          <button key={n.key} onClick={() => { setImporting(false); go(n.key) }} aria-current={view === n.key ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 text-xs font-bold ${view === n.key ? '' : 'text-muted'}`}>
            {view === n.key && <motion.span layoutId="nav-mark-small" className="absolute inset-x-2 top-0 h-1.5 bg-pen" />}
            <Icon name={n.icon} /> {n.label}
          </button>
        ))}
      </nav>

      <AnimatePresence>
        {searching && <SubjectSearch key="search" onClose={() => setSearching(false)} onPick={id => { setSearching(false); setOpenId(id) }} />}
        {openId && <SubjectSheet key="sheet" subjectId={openId} onClose={() => setOpenId(null)} />}
      </AnimatePresence>
    </CurriculumContext.Provider>
  )
}
