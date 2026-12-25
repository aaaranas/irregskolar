import { useAuth } from './hooks/useAuth'
import LoginPage from './pages/LoginPage'
import OnboardingPage from './pages/OnboardingPage'
import Dashboard from './pages/Dashboard'
import { JeepLoader } from './components/Jeepney'

export default function App() {
  const { session, needsOnboarding, loading, refreshStudent } = useAuth()

  if (loading) return <JeepLoader>Signing you in…</JeepLoader>
  if (!session) return <LoginPage />
  if (needsOnboarding) return <OnboardingPage userId={session.user.id} onComplete={refreshStudent} />
  return <Dashboard />
}
