import { useState, useMemo, useEffect, useRef } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useStudentCurriculum } from '../hooks/useStudentCurriculum'
import { useToast } from '../components/Toast'
import { Icon } from '../components/Icon'
import { ThemeToggle } from '../components/ThemeToggle'
import { ProgressRing } from '../components/ProgressRing'
import { SubjectCard } from '../components/SubjectCard'
import { CurriculumGraph } from '../components/CurriculumGraph'
import { ProgressBar } from '../components/ProgressBar'
import { SemesterPlanner } from '../components/SemesterPlanner'
import { GpaCalculator } from '../components/GpaCalculator'
import { GradeCalculator } from '../components/GradeCalculator'
import StudyPlanUpload from '../components/StudyPlanUpload'

function useCountUp(target, duration = 700) {
  const [val, setVal] = useState(target)
  const prev = useRef(target)
  useEffect(() => {
    const from = prev.current, to = target
    if (from === to) return
    let raf
    const start = performance.now()
    const tick = now => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setVal(Math.round(from + (to - from) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
      else prev.current = to
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return val
}

function Stat({ icon, label, value, suffix = '', tint = 'text-slate-700 dark:text-slate-200 bg-slate-100' }) {
  const shown = useCountUp(Number(value) || 0)
  return (
    <div className="card p-4 flex items-center gap-3.5">
      <span className={`shrink-0 w-10 h-10 rounded-xl grid place-items-center ${tint}`}>
        <Icon name={icon} className="w-5 h-5" />
      </span>
      <div>
        <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 leading-none">{shown}{suffix}</p>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{label}</p>
      </div>
    </div>
  )
}

const NAV = [
  { key: 'overview', label: 'Overview',      icon: 'grid' },
  { key: 'eligible', label: 'Available',     icon: 'bolt' },
  { key: 'all',      label: 'By semester',   icon: 'layers' },
  { key: 'plan',     label: 'My plan',       icon: 'list' },
  { key: 'graph',    label: 'Curriculum map', icon: 'map' },
  { key: 'gpa',      label: 'GPA calculator', icon: 'calculator' },
  { key: 'grade',    label: 'Grade calculator', icon: 'percent' },
]

const STATUS_FILTERS = [
  { key: 'all', label: 'All' }, { key: 'remaining', label: 'Remaining' },
  { key: 'passed', label: 'Passed' }, { key: 'failed', label: 'Failed' },
]

function DashboardSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm">
      <span className="flex items-center gap-3">
        <span className="w-4 h-4 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
        Loading your curriculum…
      </span>
    </div>
  )
}

export default function Dashboard() {
  const { student, signOut } = useAuth()
  const toast = useToast()
  const {
    allSubjects, prerequisites, studentSubjects, eligible, progress,
    loading, error, updateSubjectStatus, setManyStatuses, refresh,
  } = useStudentCurriculum(student?.id, student?.program_id)

  const [activeTab, setActiveTab] = useState('overview')
  const [importing, setImporting] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const existingProgram = student?.program_id
    ? { id: student.program_id, name: student.programs?.name, code: student.programs?.code } : null

  async function handleImported() { setImporting(false); await refresh() }

  const statusMap = useMemo(
    () => Object.fromEntries(studentSubjects.map(ss => [ss.subject_id, ss])), [studentSubjects])

  const { prereqCodesById, unlocksById } = useMemo(() => {
    const codeById = Object.fromEntries(allSubjects.map(s => [s.id, s.code]))
    const passed = new Set(studentSubjects.filter(ss => ['passed', 'waived'].includes(ss.status)).map(ss => ss.subject_id))
    const prereqCodesById = {}, unlocksById = {}
    for (const p of prerequisites) {
      ;(prereqCodesById[p.subject_id] ||= []).push(codeById[p.required_subject_id] || '?')
      if (!passed.has(p.subject_id)) unlocksById[p.required_subject_id] = (unlocksById[p.required_subject_id] || 0) + 1
    }
    return { prereqCodesById, unlocksById }
  }, [allSubjects, prerequisites, studentSubjects])

  async function changeStatus(id, status) {
    const { error } = await updateSubjectStatus(id, status)
    if (error) toast(error.message, 'error')
  }
  async function bulkSet(ids, status, label) {
    const { error } = await setManyStatuses(ids, status)
    if (error) return toast(error.message, 'error')
    toast(status ? `Marked ${ids.length} subject${ids.length !== 1 ? 's' : ''} in ${label} as passed` : `Cleared ${label}`)
  }

  const matches = s => {
    const q = query.trim().toLowerCase()
    return !q || s.code.toLowerCase().includes(q) || s.title.toLowerCase().includes(q)
  }
  const matchesStatus = s => {
    const st = statusMap[s.id]?.status
    if (statusFilter === 'all') return true
    if (statusFilter === 'remaining') return !['passed', 'waived'].includes(st)
    if (statusFilter === 'passed') return ['passed', 'waived'].includes(st)
    if (statusFilter === 'failed') return st === 'failed'
    return true
  }

  const semesterGroups = useMemo(() => {
    const groups = new Map()
    for (const s of allSubjects) {
      const key = `${s.year_level ?? 9}-${s.semester ?? 9}`
      if (!groups.has(key)) groups.set(key, { year: s.year_level, semester: s.semester, subjects: [] })
      groups.get(key).subjects.push(s)
    }
    return [...groups.values()].sort((a, b) => (a.year ?? 9) - (b.year ?? 9) || (a.semester ?? 9) - (b.semester ?? 9))
  }, [allSubjects])

  const availableSorted = useMemo(
    () => [...eligible].sort((a, b) => (unlocksById[b.id] || 0) - (unlocksById[a.id] || 0) || a.code.localeCompare(b.code)),
    [eligible, unlocksById])

  const remainingUnits = useMemo(() => {
    const done = new Set(studentSubjects.filter(ss => ['passed', 'waived'].includes(ss.status)).map(ss => ss.subject_id))
    return allSubjects.filter(s => !done.has(s.id)).reduce((sum, s) => sum + (s.units || 0), 0)
  }, [allSubjects, studentSubjects])

  const totalUnits = allSubjects.reduce((sum, s) => sum + (s.units || 0), 0)
  const doneUnits = totalUnits - remainingUnits
  const pctDone = totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0

  if (loading) return <DashboardSkeleton />
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-600">Error: {error}</div>

  if (importing) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card w-full max-w-3xl p-8 space-y-6 animate-fade-in-up">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Import a study plan</h1>
            <p className="text-slate-600 dark:text-slate-300 text-sm mt-1">
              Upload the program-of-study PDF for {existingProgram?.name}. We'll read the subjects so you can review and save them.
            </p>
          </div>
          <StudyPlanUpload existingProgram={existingProgram} onSaved={handleImported} onCancel={() => setImporting(false)} />
        </div>
      </div>
    )
  }

  const firstName = student?.name?.split(' ')[0]
  const showSearch = activeTab === 'eligible' || activeTab === 'all'

  const NavButton = ({ item, className = '' }) => (
    <button
      onClick={() => setActiveTab(item.key)}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
        activeTab === item.key ? 'bg-brand-700 text-white shadow-soft' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100'
      } ${className}`}
    >
      <Icon name={item.icon} className="w-[18px] h-[18px]" />
      {item.label}
    </button>
  )

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-0 h-screen border-r border-slate-200/70 dark:border-white/10 bg-white/60 dark:bg-slate-900/40 backdrop-blur-sm px-4 py-5">
        <div className="flex items-center gap-2 px-2 mb-7">
          <span className="w-8 h-8 rounded-lg bg-brand-700 text-white grid place-items-center"><Icon name="cap" className="w-5 h-5" /></span>
          <span className="text-brand-800 font-bold text-lg font-display tracking-tight">IrregSkolar</span>
        </div>

        <nav className="flex flex-col gap-1">
          {NAV.map(item => <NavButton key={item.key} item={item} />)}
        </nav>

        <button onClick={() => setImporting(true)} className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30 bg-brand-50/60 dark:bg-brand-500/10 hover:bg-brand-50 dark:hover:bg-brand-500/20 transition-colors">
          <Icon name="upload" className="w-[18px] h-[18px]" /> Import study plan
        </button>

        <div className="mt-auto pt-4 border-t border-slate-200/70 dark:border-white/10">
          {student?.programs?.code && (
            <p className="px-2 text-[11px] font-semibold text-brand-700 uppercase tracking-wide">{student.programs.code}</p>
          )}
          <div className="flex items-center justify-between px-2 mt-1.5">
            <span className="text-sm text-slate-600 dark:text-slate-300 truncate">{student?.name}</span>
            <div className="flex items-center gap-1">
              <ThemeToggle className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800" />
              <button onClick={signOut} title="Sign out" className="w-8 h-8 rounded-lg grid place-items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"><Icon name="logout" className="w-[18px] h-[18px]" /></button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-20 bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-brand-700 text-white grid place-items-center"><Icon name="cap" className="w-4 h-4" /></span>
            <span className="text-brand-800 dark:text-brand-300 font-bold font-display tracking-tight">IrregSkolar</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <ThemeToggle />
            <button onClick={() => setImporting(true)} className="text-brand-700 dark:text-brand-300"><Icon name="upload" className="w-5 h-5" /></button>
            <button onClick={signOut}><Icon name="logout" className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="flex gap-1 px-3 pb-2 overflow-x-auto">
          {NAV.map(item => (
            <button key={item.key} onClick={() => setActiveTab(item.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                activeTab === item.key ? 'bg-brand-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              <Icon name={item.icon} className="w-4 h-4" /> {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 min-w-0 px-5 sm:px-8 py-8 max-w-5xl mx-auto w-full">
        {/* Calculators — available regardless of whether a curriculum is loaded */}
        {(activeTab === 'gpa' || activeTab === 'grade') ? (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {NAV.find(n => n.key === activeTab)?.label}
            </h1>
            {activeTab === 'gpa'   && <GpaCalculator semesterGroups={semesterGroups} />}
            {activeTab === 'grade' && <GradeCalculator />}
          </div>
        ) : allSubjects.length === 0 ? (
          <div className="card border-2 border-dashed border-brand-300 dark:border-brand-500/30 bg-brand-50/40 dark:bg-brand-500/5 p-12 text-center space-y-3 animate-fade-in-up">
            <span className="w-14 h-14 mx-auto rounded-2xl bg-brand-100 dark:bg-brand-500/15 text-brand-700 dark:text-brand-300 grid place-items-center"><Icon name="upload" className="w-7 h-7" /></span>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">No curriculum loaded yet</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              Upload your <span className="font-medium">{student?.programs?.name}</span> study-plan PDF and we'll read the subjects so you can mark what you've taken and plan the rest.
            </p>
            <button onClick={() => setImporting(true)} className="btn-primary mx-auto"><Icon name="upload" className="w-4 h-4" /> Upload study-plan PDF</button>
          </div>
        ) : (
          <div className="space-y-7">
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                <div>
                  <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Kumusta, {firstName}.</h1>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{student?.programs?.name}</p>
                </div>

                {/* Hero */}
                <div className="card overflow-hidden">
                  <div className="grid sm:grid-cols-[auto,1fr] gap-6 p-6 items-center">
                    <div className="mx-auto"><ProgressRing value={pctDone} label="of units done" /></div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">You're well on your way</p>
                        <p className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {remainingUnits} units across {allSubjects.length - (progress.passed || 0) - (progress.waived || 0)} subjects to go
                        </p>
                      </div>
                      <ProgressBar progress={progress} total={allSubjects.length} />
                      <button onClick={() => setActiveTab('eligible')} className="btn-primary">
                        <Icon name="bolt" className="w-4 h-4" /> {eligible.length} available to enroll
                        <Icon name="arrowRight" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <Stat icon="bolt"   label="Available now"   value={eligible.length} tint="text-gold-700 bg-gold-100 dark:text-gold-300 dark:bg-gold-500/15" />
                  <Stat icon="check"  label="Subjects passed" value={progress.passed || 0} tint="text-brand-700 bg-brand-100 dark:text-brand-300 dark:bg-brand-500/15" />
                  <Stat icon="flag"   label="Units remaining" value={remainingUnits} tint="text-slate-700 bg-slate-100 dark:text-slate-200 dark:bg-slate-800" />
                  <Stat icon="sparkles" label="Units completed" value={doneUnits} tint="text-brand-700 bg-brand-100 dark:text-brand-300 dark:bg-brand-500/15" />
                </div>

                {/* Recommended next */}
                {availableSorted.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2"><Icon name="sparkles" className="w-4 h-4 text-gold-600" /> Recommended next</h3>
                      <button onClick={() => setActiveTab('eligible')} className="text-xs text-brand-700 hover:text-brand-800 font-medium flex items-center gap-1">See all <Icon name="arrowRight" className="w-3.5 h-3.5" /></button>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Subjects you can take now, ranked by how many more they unlock.</p>
                    <ul className="divide-y divide-slate-100 dark:divide-white/10">
                      {availableSorted.slice(0, 5).map(s => (
                        <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <span className="font-medium text-sm text-slate-800 dark:text-slate-100">{s.code}</span>
                            <span className="text-sm text-slate-600 dark:text-slate-300 ml-2">{s.title}</span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {unlocksById[s.id] > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-700 bg-gold-100 rounded-full px-2 py-0.5">
                                <Icon name="unlock" className="w-3 h-3" /> {unlocksById[s.id]}
                              </span>
                            )}
                            <span className="text-xs text-slate-500 dark:text-slate-400">{s.units}u</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {/* Section header + search for list tabs */}
            {activeTab !== 'overview' && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {NAV.find(n => n.key === activeTab)?.label}
                </h1>
                {showSearch && (
                  <div className="relative sm:w-72">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400"><Icon name="search" className="w-4 h-4" /></span>
                    <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search code or title…" aria-label="Search subjects" className="input pl-9 py-2" />
                  </div>
                )}
              </div>
            )}

            {/* AVAILABLE */}
            {activeTab === 'eligible' && (
              availableSorted.filter(matches).length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400 text-sm py-12 text-center">
                  {query ? 'No available subjects match your search.' : 'No subjects are available yet. Mark your completed subjects to unlock more.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableSorted.filter(matches).map(s => (
                    <SubjectCard key={s.id} subject={s} status="eligible" onStatusChange={changeStatus}
                      prereqCodes={prereqCodesById[s.id]} unlocks={unlocksById[s.id] || 0} />
                  ))}
                </div>
              )
            )}

            {/* BY SEMESTER */}
            {activeTab === 'all' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-sm text-slate-600 dark:text-slate-300">Mark what you've taken — use <span className="font-medium">Mark all passed</span> to tick a finished semester at once.</p>
                  <div className="segmented w-fit">
                    {STATUS_FILTERS.map(f => (
                      <button key={f.key} onClick={() => setStatusFilter(f.key)}
                        className={`segmented-item !text-xs !py-1 ${statusFilter === f.key ? 'segmented-item-active' : ''}`}>{f.label}</button>
                    ))}
                  </div>
                </div>
                {semesterGroups.map(group => {
                  const visible = group.subjects.filter(s => matches(s) && matchesStatus(s))
                  if (visible.length === 0) return null
                  const ids = group.subjects.map(s => s.id)
                  const label = `${group.year ? `Year ${group.year}` : 'Unscheduled'}${group.semester === 3 ? ' · Midyear' : group.semester ? ` · Sem ${group.semester}` : ''}`
                  return (
                    <div key={`${group.year}-${group.semester}`} className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-1.5">
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</h3>
                        <div className="flex items-center gap-3 text-xs">
                          <button onClick={() => bulkSet(ids, 'passed', label)} className="text-brand-700 hover:text-brand-800 font-medium">Mark all passed</button>
                          <button onClick={() => bulkSet(ids, null, label)} className="text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">Clear</button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {visible.map(s => {
                          const record = statusMap[s.id]
                          return <SubjectCard key={s.id} subject={s} status={record?.status ?? 'locked'} grade={record?.grade}
                            onStatusChange={changeStatus} selectable prereqCodes={prereqCodesById[s.id]} />
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {activeTab === 'plan' && (
              <SemesterPlanner allSubjects={allSubjects} prerequisites={prerequisites} studentSubjects={studentSubjects} />
            )}

            {activeTab === 'graph' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {[['Passed', 'bg-green-500'], ['Enrolled', 'bg-blue-500'], ['Available', 'bg-amber-500'], ['Locked', 'bg-slate-400'], ['Failed', 'bg-red-500']].map(([l, c]) => (
                    <span key={l} className="flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${c}`} /> {l}</span>
                  ))}
                </div>
                <CurriculumGraph subjects={allSubjects} prerequisites={prerequisites} statusMap={statusMap} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
