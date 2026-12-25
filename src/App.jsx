import { useAuth } from './hooks/useAuth'
import LoginPage from './pages/LoginPage'
import OnboardingPage from './pages/OnboardingPage'
import Dashboard from './pages/Dashboard'
import { PaperLoader } from './components/Stamp'

export default function App() {
  const { session, needsOnboarding, loading, refreshStudent } = useAuth()

  if (loading) return <PaperLoader>Signing you in…</PaperLoader>
  if (!session) return <LoginPage />
  if (needsOnboarding) return <OnboardingPage userId={session.user.id} onComplete={refreshStudent} />
  return <Dashboard />
}
