import { useAuth } from './hooks/useAuth'
import LoginPage from './pages/LoginPage'
import OnboardingPage from './pages/OnboardingPage'
import Dashboard from './pages/Dashboard'

export default function App() {
  const { session, needsOnboarding, loading, refreshStudent } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm">
        <span className="flex items-center gap-3">
          <span className="w-4 h-4 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
          Loading…
        </span>
      </div>
    )
  }

  if (!session) return <LoginPage />
  if (needsOnboarding) return <OnboardingPage userId={session.user.id} onComplete={refreshStudent} />
  return <Dashboard />
}