import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

/**
 * Provides current auth session + student profile.
 */
export function useAuth() {
  const [session, setSession]   = useState(null)
  const [student, setStudent]   = useState(null)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchStudent(session.user.id)
      else setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchStudent(session.user.id)
      else { setStudent(null); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchStudent(userId) {
    const { data } = await supabase
      .from('students')
      .select('*, programs(code, name)')
      .eq('id', userId)
      .single()
    setStudent(data)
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

  return { session, student, loading, signIn, signUp, signOut }
}
