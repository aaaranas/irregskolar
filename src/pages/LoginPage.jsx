import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { Icon } from '../components/Icon'
import { ThemeToggle } from '../components/ThemeToggle'

const FEATURES = [
  { icon: 'bolt',     text: 'See exactly what you can enroll in next' },
  { icon: 'list',     text: 'Get the fastest plan to graduation' },
  { icon: 'layers',   text: 'Track every subject across all semesters' },
]

export default function LoginPage() {
  const { signIn, signUp } = useAuth()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = isSignUp
      ? await signUp(email, password)
      : await signIn(email, password)
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 text-white relative overflow-hidden">
        <div className="absolute -right-28 -top-28 w-96 h-96 rounded-full bg-white/[0.06]" />
        <div className="absolute -left-20 bottom-4 w-80 h-80 rounded-full bg-white/[0.05]" />
        <div className="absolute right-10 top-1/3 w-40 h-40 rounded-full bg-gold-400/10 blur-2xl" />

        <div className="relative flex items-center gap-2.5 text-xl font-bold font-display tracking-tight">
          <span className="w-9 h-9 rounded-xl bg-white/15 grid place-items-center"><Icon name="cap" className="w-5 h-5" /></span>
          IrregSkolar
        </div>

        <div className="relative space-y-8 max-w-md">
          <div className="space-y-4">
            <h2 className="text-4xl font-bold leading-[1.1] font-display">
              Stop cross-checking your curriculum by hand.
            </h2>
            <ul className="space-y-2.5">
              {FEATURES.map(f => (
                <li key={f.text} className="flex items-center gap-3 text-brand-50/90 text-sm">
                  <span className="w-7 h-7 rounded-lg bg-white/10 grid place-items-center shrink-0">
                    <Icon name={f.icon} className="w-4 h-4" />
                  </span>
                  {f.text}
                </li>
              ))}
            </ul>
          </div>

          {/* Bisaya encouragement */}
          <figure className="relative rounded-2xl bg-white/[0.07] border border-white/10 p-5 backdrop-blur-sm">
            <span className="absolute -top-3 left-4 text-5xl leading-none text-gold-400/60 font-display select-none">“</span>
            <blockquote className="text-lg font-medium font-display leading-snug">
              Hinay-hinay, basta kanunay.
            </blockquote>
            <figcaption className="mt-2 text-sm text-brand-100/80">
              Slow but steady — as long as you keep going.
              <span className="block text-xs text-brand-200/60 mt-1">— Cebuano saying</span>
            </figcaption>
          </figure>
        </div>

        <p className="relative text-xs text-brand-200/70">
          For UP Cebu irregular students
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 bg-slate-50/40 dark:bg-transparent relative">
        <ThemeToggle className="absolute top-4 right-4 w-9 h-9 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800" />

        <div className="w-full max-w-sm space-y-8 animate-fade-in-up">
          <div className="lg:hidden flex items-center gap-2.5 text-xl font-bold text-brand-700 font-display tracking-tight">
            <span className="w-9 h-9 rounded-xl bg-brand-700 text-white grid place-items-center"><Icon name="cap" className="w-5 h-5" /></span>
            IrregSkolar
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="text-slate-600 dark:text-slate-300 text-sm mt-1">
              {isSignUp ? 'Sign up with your UP Mail to get started.' : 'Sign in to see your curriculum.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">UP Mail</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="yourid@up.edu.ph"
                required
                className="input"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                className="input"
              />
            </div>

            {error && (
              <p className="text-red-700 dark:text-red-300 text-xs bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
            </button>
          </form>

          {/* Mobile-only quote */}
          <p className="lg:hidden text-center text-xs text-slate-500 dark:text-slate-400 italic">
            “Hinay-hinay, basta kanunay.” — slow but steady.
          </p>

          <button
            onClick={() => { setIsSignUp(v => !v); setError('') }}
            className="w-full text-sm text-slate-600 dark:text-slate-300 hover:text-brand-700 dark:hover:text-brand-300 text-center transition-colors"
          >
            {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
          </button>
        </div>
      </div>
    </div>
  )
}
