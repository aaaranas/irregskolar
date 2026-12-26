import { useAuth } from './hooks/useAuth'
import LoginPage from './pages/LoginPage'
import OnboardingPage from './pages/OnboardingPage'
import Dashboard from './pages/Dashboard'
import { Loader } from './components/Loader'

export default function App() {
  const { session, needsOnboarding, loading, refreshStudent } = useAuth()

  if (loading) return <Loader>Signing you in…</Loader>
  if (!session) return <LoginPage />
  if (needsOnboarding) return <OnboardingPage userId={session.user.id} onComplete={refreshStudent} />
  return <Dashboard />
}
