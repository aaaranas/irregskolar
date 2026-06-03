import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useStudentCurriculum } from '../hooks/useStudentCurriculum'
import { SubjectCard } from '../components/SubjectCard'
import { CurriculumGraph } from '../components/CurriculumGraph'
import { ProgressBar } from '../components/ProgressBar'
import { SemesterPlanner } from '../components/SemesterPlanner'
import StudyPlanUpload from '../components/StudyPlanUpload'

export default function Dashboard() {
  const { student, signOut } = useAuth()
  const {
    allSubjects,
    prerequisites,
    studentSubjects,
    eligible,
    progress,
    loading,
    error,
    updateSubjectStatus,
    refresh,
  } = useStudentCurriculum(student?.id, student?.program_id)

  const [activeTab, setActiveTab] = useState('eligible') // 'eligible' | 'all' | 'plan' | 'graph'
  const [importing, setImporting] = useState(false)

  const existingProgram = student?.program_id
    ? { id: student.program_id, name: student.programs?.name, code: student.programs?.code }
    : null

  async function handleImported() {
    setImporting(false)
    await refresh()
  }

  const statusMap = Object.fromEntries(
    studentSubjects.map(ss => [ss.subject_id, ss])
  )

  // Group subjects by their recommended Year / Semester for the "By semester" view.
  const semesterGroups = (() => {
    const groups = new Map()
    for (const s of allSubjects) {
      const key = `${s.year_level ?? 9}-${s.semester ?? 9}`
      if (!groups.has(key)) groups.set(key, { year: s.year_level, semester: s.semester, subjects: [] })
      groups.get(key).subjects.push(s)
    }
    return [...groups.values()].sort(
      (a, b) => (a.year ?? 9) - (b.year ?? 9) || (a.semester ?? 9) - (b.semester ?? 9)
    )
  })()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading your curriculum…
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-600">
        Error: {error}
      </div>
    )
  }

  if (importing) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 w-full max-w-3xl p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-green-700">Import a study plan</h1>
            <p className="text-gray-500 text-sm mt-1">
              Upload the program-of-study PDF for {existingProgram?.name}. We'll read the subjects so you
              can review and save them.
            </p>
          </div>
          <StudyPlanUpload
            existingProgram={existingProgram}
            onSaved={handleImported}
            onCancel={() => setImporting(false)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-green-700 font-bold text-lg">IrregSkolar</span>
            <span className="ml-2 text-gray-400 text-sm">{student?.programs?.name}</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setImporting(true)}
              className="text-xs text-green-700 hover:text-green-800 font-medium"
            >
              Import study plan
            </button>
            <span className="text-sm text-gray-600">{student?.name}</span>
            <button
              onClick={signOut}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* Greeting + progress */}
        <section className="space-y-3">
          <h1 className="text-xl font-semibold text-gray-800">
            Kumusta, {student?.name?.split(' ')[0]}!
          </h1>
          <p className="text-sm text-gray-500">
            {eligible.length} subject{eligible.length !== 1 ? 's' : ''} available to enroll next ·{' '}
            <span className="text-green-700 font-medium">{progress.passed || 0} passed</span>
            {' '}of {allSubjects.length} total
          </p>
          <ProgressBar progress={progress} total={allSubjects.length} />
        </section>

        {/* Empty program → prompt to import a study plan */}
        {allSubjects.length === 0 && (
          <section className="border-2 border-dashed border-green-300 bg-green-50 rounded-2xl p-8 text-center space-y-3">
            <h2 className="text-lg font-semibold text-gray-800">No curriculum loaded yet</h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Upload your <span className="font-medium">{student?.programs?.name}</span> study-plan PDF and
              we'll read the subjects so you can mark what you've taken and plan the rest.
            </p>
            <button
              onClick={() => setImporting(true)}
              className="inline-block bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-green-800 transition-colors"
            >
              Upload study-plan PDF
            </button>
          </section>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {[
            { key: 'eligible', label: `Available (${eligible.length})` },
            { key: 'all',      label: `By semester (${allSubjects.length})` },
            { key: 'plan',     label: 'My plan' },
            { key: 'graph',    label: 'Curriculum map' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.key
                  ? 'border-green-700 text-green-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === 'eligible' && (
          <section>
            {eligible.length === 0 ? (
              <p className="text-gray-400 text-sm py-8 text-center">
                No subjects are available yet. Mark your completed subjects to unlock more.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {eligible.map(s => (
                  <SubjectCard
                    key={s.id}
                    subject={s}
                    status="eligible"
                    onStatusChange={updateSubjectStatus}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'all' && (
          <section className="space-y-8">
            <p className="text-sm text-gray-500">
              Mark the subjects you've already taken in previous semesters. Set each one to
              <span className="font-medium"> Passed</span>,<span className="font-medium"> Failed</span>, or another status —
              your available subjects and plan update automatically.
            </p>
            {semesterGroups.map(group => (
              <div key={`${group.year}-${group.semester}`} className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1">
                  {group.year ? `Year ${group.year}` : 'Unscheduled'}
                  {group.semester === 3 ? ' · Midyear' : group.semester ? ` · Semester ${group.semester}` : ''}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.subjects.map(s => {
                    const record = statusMap[s.id]
                    return (
                      <SubjectCard
                        key={s.id}
                        subject={s}
                        status={record?.status ?? 'locked'}
                        grade={record?.grade}
                        onStatusChange={updateSubjectStatus}
                        selectable
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'plan' && (
          <section>
            <SemesterPlanner
              allSubjects={allSubjects}
              prerequisites={prerequisites}
              studentSubjects={studentSubjects}
            />
          </section>
        )}

        {activeTab === 'graph' && (
          <section>
            <p className="text-xs text-gray-400 mb-3">
              Green = passed · Blue = enrolled · Yellow = available · Gray = locked · Red = failed
            </p>
            <CurriculumGraph
              subjects={allSubjects}
              prerequisites={prerequisites}
              statusMap={statusMap}
            />
          </section>
        )}
      </main>
    </div>
  )
}
