import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useStudentCurriculum } from '../hooks/useStudentCurriculum'
import { SubjectCard } from '../components/SubjectCard'
import { CurriculumGraph } from '../components/CurriculumGraph'
import { ProgressBar } from '../components/ProgressBar'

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
  } = useStudentCurriculum(student?.id, student?.program_id)

  const [activeTab, setActiveTab] = useState('eligible') // 'eligible' | 'all' | 'graph'

  const statusMap = Object.fromEntries(
    studentSubjects.map(ss => [ss.subject_id, ss])
  )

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

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {[
            { key: 'eligible', label: `Available (${eligible.length})` },
            { key: 'all',      label: `All subjects (${allSubjects.length})` },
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
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {allSubjects.map(s => {
              const record = statusMap[s.id]
              return (
                <SubjectCard
                  key={s.id}
                  subject={s}
                  status={record?.status ?? 'locked'}
                  grade={record?.grade}
                  onStatusChange={updateSubjectStatus}
                />
              )
            })}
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
