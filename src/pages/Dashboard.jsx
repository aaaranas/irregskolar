import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { useAuth } from '../hooks/useAuth'
import { useStudentCurriculum } from '../hooks/useStudentCurriculum'
import { useToast } from '../components/Toast'
import { Brand } from '../components/Brand'
import { Loader } from '../components/Loader'
import { AccountMenu } from '../components/AccountMenu'
import { SubjectSheet } from '../components/SubjectSheet'
import { SubjectSearch } from '../components/SubjectSearch'
import StudyPlanUpload from '../components/StudyPlanUpload'
import { CurriculumContext } from '../views/CurriculumContext'
import { ChecklistView } from '../views/ChecklistView'
import { NextTermView } from '../views/NextTermView'
import { PlanView } from '../views/PlanView'
import { GradesView } from '../views/GradesView'
import { getChain, getEligibleSubjects } from '../lib/eligibility'
import { PASSING_MAX } from '../lib/grades'
import { generatePlan } from '../lib/planner'
import { STATUS, isDone } from '../lib/status'

const MapView = lazy(() => import('../views/MapView'))

// In the order a student works: mark what's done, pick what's next, look ahead, check grades.
const NAV = [
  { key: 'checklist', label: 'Checklist' },
  { key: 'next',      label: 'Next term' },
  { key: 'plan',      label: 'Plan' },
  { key: 'grades',    label: 'Grades' },
]
const VIEWS = [...NAV.map(n => n.key), 'map']
const viewFromHash = () => {
  const key = window.location.hash.slice(1)
  return VIEWS.includes(key) ? key : 'checklist'
}
function useStored(key, fallback) {
  const [value, setValue] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } })
  const store = next => { setValue(next); try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* not saved in private mode */ } }
  return [value, store]
}
const sum = subjects => subjects.reduce((total, s) => total + (s.units || 0), 0)

export default function Dashboard() {
  const { student, signOut } = useAuth()
  const toast = useToast()
  const data = useStudentCurriculum(student?.id, student?.program_id)
  const { allSubjects, prerequisites, studentSubjects, eligible, progress, loading, error, save, restore, refresh } = data

  const [view, setView] = useState(viewFromHash)
  const [mapFocus, setMapFocus] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [searching, setSearching] = useState(false)
  const [importing, setImporting] = useState(false)
  const [load, setLoad] = useState(() => new Set()) // subjects ticked for next term, kept while moving between pages
  const [capText, setCap] = useStored('unit-cap', 18)
  const [inOrderChoice, setInOrder] = useStored('plan-in-order', null)
  const cap = Number(capText) || 18

  const go = useCallback((key, { focus = null } = {}) => {
    setView(key); setMapFocus(focus); setOpenId(null); setImporting(false)
    if (window.location.hash.slice(1) !== key) window.history.pushState(null, '', `#${key}`)
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const onPop = () => { setView(viewFromHash()); setOpenId(null); setImporting(false) }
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
    // Without prerequisite data, the recommended order is all that keeps a plan sensible.
    const inOrder = inOrderChoice ?? !prerequisites.some(p => byId.has(p.subject_id))
    const plan = generatePlan(allSubjects, prerequisites, studentSubjects, { maxUnits: cap, inferFromSequence: inOrder })
    const enrolledNow = studentSubjects.some(r => r.status === 'enrolled' && byId.has(r.subject_id))
    return {
      allSubjects, prerequisites, studentSubjects, progress, byId, records, statusOf, waiting, inOrder, plan,
      needs: id => direct(id, 'subject_id', 'required_subject_id'),
      opens: id => direct(id, 'required_subject_id', 'subject_id'),
      terms: [...groups.values()].sort((a, b) => a.key.localeCompare(b.key)),
      ranked: [...eligible].sort((a, b) => waiting(b.id) - waiting(a.id) || (a.year_level ?? 9) - (b.year_level ?? 9) || a.code.localeCompare(b.code)),
      totalUnits, doneUnits, remainingUnits: totalUnits - doneUnits,
      termsLeft: plan.termsToFinish + (enrolledNow ? 1 : 0),
    }
  }, [allSubjects, prerequisites, studentSubjects, eligible, progress, cap, inOrderChoice])

  /**
   * Set one status on one or more subjects, say what it opened, and offer Undo.
   * `label` names a group ("Year 1, sem 2"). Returns whether it was saved.
   */
  async function mark(ids, status, label, grade) {
    const before = studentSubjects.filter(r => ids.includes(r.subject_id))
    // Retaking a failed subject keeps the old grade on record until a new one replaces it.
    const { error } = await save(ids, status, grade ?? (status === 'enrolled' ? undefined : null))
    if (error) { toast(error.message, { error: true }); return false }

    const what = label ?? ids.map(id => curriculum.byId.get(id).code).join(', ')
    let text = status ? `${what}: ${STATUS[status].label.toLowerCase()}${grade ? `, ${Number(grade).toFixed(2)}` : ''}.` : `${what}: mark erased.`
    if (isDone(status)) {
      const was = new Set(eligible.map(s => s.id))
      const after = [...studentSubjects.filter(r => !ids.includes(r.subject_id)), ...ids.map(subject_id => ({ subject_id, status }))]
      const opened = getEligibleSubjects(allSubjects, prerequisites, after).filter(s => !was.has(s.id) && !ids.includes(s.id)).map(s => s.code)
      if (opened.length) text += ` Opens ${opened.slice(0, 4).join(', ')}${opened.length > 4 ? ` and ${opened.length - 4} more` : ''}.`
    }
    toast(text, { undo: async () => {
      const { error } = await restore(ids, before)
      if (error) toast(error.message, { error: true })
    } })
    return true
  }
  const setGrade = (id, g) => mark([id], g <= PASSING_MAX ? 'passed' : g === 4 ? 'incomplete' : 'failed', undefined, String(g))

  if (loading) return <Loader>Loading your curriculum…</Loader>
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
  const context = { ...curriculum, cap: capText, setCap, setInOrder, mark, setGrade, openSubject: setOpenId, showOnMap: id => go('map', { focus: id }) }
  const section = importing ? null : view === 'map' ? 'checklist' : view

  return (
    <CurriculumContext.Provider value={context}>
      <a href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus() }} className="sr-only focus:not-sr-only focus:fixed focus:z-[80] focus:top-2 focus:left-2 focus:bg-surface focus:p-3">Skip to content</a>
      <header className="no-print sticky top-0 z-40 bg-band">
        <div className="max-w-page mx-auto px-4 sm:px-8 flex items-center h-14 lg:h-16">
          <Brand className="!text-xl lg:!text-2xl" />
          <nav aria-label="Main" className="hidden lg:flex self-stretch ml-10">
            {NAV.map(n => (
              <button key={n.key} onClick={() => go(n.key)} aria-current={section === n.key ? 'page' : undefined}
                className={`px-4 font-bold ${section === n.key ? 'bg-ground' : 'hover:text-pen'}`}>{n.label}</button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-4">
            {!empty && <button onClick={() => setSearching(true)} title="Ctrl K" className="h-10 px-2 font-bold hover:text-pen">Find<span className="hidden sm:inline"> a subject</span></button>}
            <AccountMenu name={student.name?.split(' ')[0]} onImport={() => setImporting(true)} onSignOut={signOut} />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="max-w-page mx-auto px-4 sm:px-8 pt-6 sm:pt-9 pb-28 lg:pb-16 outline-none">
        {importing ? (
          <div className="max-w-4xl space-y-5">
            <h1 className="title">Import a study plan</h1>
            <StudyPlanUpload existingProgram={existingProgram} onSaved={async () => { await refresh(); go('checklist') }} onCancel={() => setImporting(false)} />
          </div>
        ) : empty && view !== 'grades' ? (
          <div className="max-w-xl">
            <h1 className="title">Load your study plan first</h1>
            <p className="mt-3">There are no subjects for {existingProgram.name ?? 'your program'} yet. Upload its study-plan PDF. You can check every subject before anything is saved.</p>
            <button onClick={() => setImporting(true)} className="btn-main mt-5">Upload study plan</button>
          </div>
        ) : <>
          {view === 'checklist' && <ChecklistView go={go} />}
          {view === 'map' && <Suspense fallback={<p className="text-muted">Loading the map…</p>}><MapView key={mapFocus} initialFocus={mapFocus} go={go} /></Suspense>}
          {view === 'next' && <NextTermView load={load} setLoad={setLoad} go={go} />}
          {view === 'plan' && <PlanView go={go} setLoad={setLoad} />}
          {view === 'grades' && <GradesView />}
        </>}
      </main>

      <nav aria-label="Main" className="no-print lg:hidden fixed z-40 bottom-0 inset-x-0 h-16 bg-band border-t border-print grid grid-cols-4">
        {NAV.map(n => (
          <button key={n.key} onClick={() => go(n.key)} aria-current={section === n.key ? 'page' : undefined}
            className={`font-bold ${section === n.key ? 'bg-ground' : ''}`}>{n.label}</button>
        ))}
      </nav>

      <AnimatePresence>
        {searching && <SubjectSearch key="search" onClose={() => setSearching(false)} onPick={id => { setSearching(false); setOpenId(id) }} />}
        {openId && <SubjectSheet key="sheet" subjectId={openId} onClose={() => setOpenId(null)} />}
      </AnimatePresence>
    </CurriculumContext.Provider>
  )
}
