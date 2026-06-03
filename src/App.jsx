import { useAuth } from './hooks/useAuth'
import LoginPage from './pages/LoginPage'
import OnboardingPage from './pages/OnboardingPage'
import Dashboard from './pages/Dashboard'

export default function App() {
  const { session, needsOnboarding, loading, refreshStudent } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400 text-sm">
        Loading…
      </div>
    )
  }

  if (!session) return <LoginPage />
  if (needsOnboarding) return <OnboardingPage userId={session.user.id} onComplete={refreshStudent} />
  return <Dashboard />
}