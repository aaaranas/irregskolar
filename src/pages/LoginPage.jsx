import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '../hooks/useAuth'
import { Brand } from '../components/Brand'
import { MarkedUpSheet } from '../components/MarkedUpSheet'
import { ThemeToggle } from '../components/ThemeToggle'

export default function LoginPage() {
  const { signIn, signUp } = useAuth()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [error,    setError]    = useState('')
  const [notice,   setNotice]   = useState('')
  const [loading,  setLoading]  = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setNotice('')
    setLoading(true)
    const { data, error } = isSignUp ? await signUp(email, password) : await signIn(email, password)
    if (error) setError(error.message)
    else if (isSignUp && !data.session) setNotice(`Check ${email} for a confirmation link, then sign in here.`)
    setLoading(false)
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(24rem,2fr)_3fr] grid-rows-[1fr_auto] lg:grid-rows-1">
      <main className="bg-surface flex flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Brand />
          <ThemeToggle className="w-10 h-10 rounded text-muted hover:text-ink hover:bg-sunken" />
        </div>

        <div className="w-full max-w-sm m-auto py-10">
          <h1 className="title">{isSignUp ? 'Create account' : 'Sign in'}</h1>
          <form onSubmit={handleSubmit} className="space-y-5 mt-7">
            <div>
              <label htmlFor="email" className="block font-bold mb-1.5">UP Mail</label>
              <input id="email" name="email" type="email" autoComplete="email" required className="field"
                value={email} onChange={e => setEmail(e.target.value)} placeholder="yourid@up.edu.ph" />
            </div>
            <div>
              <div className="flex justify-between mb-1.5">
                <label htmlFor="password" className="font-bold">Password</label>
                <button type="button" onClick={() => setShowPassword(v => !v)} className="text-muted hover:text-ink underline underline-offset-4">
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} required className="field"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                value={password} onChange={e => setPassword(e.target.value)} />
            </div>

            <AnimatePresence>
              {(error || notice) && (
                <motion.p role={error ? 'alert' : 'status'} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className={`font-bold ${error ? 'text-failed' : 'text-passed'}`}>{error || notice}</motion.p>
              )}
            </AnimatePresence>

            <button type="submit" disabled={loading} className="btn-main w-full py-3.5">
              {loading ? (isSignUp ? 'Creating account…' : 'Signing in…') : isSignUp ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <p className="mt-6 text-muted">
            {isSignUp ? 'Already have an account?' : 'First time here?'}{' '}
            <button onClick={() => { setIsSignUp(v => !v); setError(''); setNotice('') }} className="link">
              {isSignUp ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
      </main>
      <section className="bg-folder border-t lg:border-t-0 lg:border-l border-line overflow-hidden flex flex-col justify-center gap-12 px-6 py-12 sm:px-12 xl:px-20">
        <div>
          <h2 className="font-form text-5xl xl:text-6xl leading-[0.95] text-print max-w-[13ch]">Your checklist, already marked</h2>
          <p className="mt-4 text-lg max-w-[46ch]">Tick off what you've passed. IrregSkolar highlights what you can enroll in next and counts the terms you have left.</p>
        </div>
        <MarkedUpSheet />
      </section>
    </div>
  )
}
