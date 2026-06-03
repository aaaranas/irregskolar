import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

/**
 * Provides current auth session + student profile.
 * needsOnboarding = true when student row exists but program_id is not yet set.
 */
export function useAuth() {
  const [session,         setSession]         = useState(null)
  const [student,         setStudent]         = useState(null)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [loading,         setLoading]         = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchStudent(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchStudent(session.user.id)
      else { setStudent(null); setNeedsOnboarding(false); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchStudent(userId) {
    const { data } = await supabase
      .from('students')
      .select('*, programs(code, name)')
      .eq('id', userId)
      .single()

    if (!data || !data.program_id) {
      setNeedsOnboarding(true)
      setStudent(data)
    } else {
      setNeedsOnboarding(false)
      setStudent(data)
    }
    setLoading(false)
  }

  async function signIn(email, password) {
    return supabase.auth.signInWithPassword({ email, password })
  }

  async function signUp(email, password) {
    return supabase.auth.signUp({ email, password })
  }

  async function signOut() {
    return supabase.auth.signOut()
  }

  async function refreshStudent() {
    if (session) await fetchStudent(session.user.id)
  }

  return { session, student, needsOnboarding, loading, signIn, signUp, signOut, refreshStudent }
}