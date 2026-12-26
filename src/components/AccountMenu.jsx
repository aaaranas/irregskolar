import { useEffect, useRef, useState } from 'react'

export function AccountMenu({ name, onImport, onSignOut }) {
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const root = useRef(null)

  useEffect(() => {
    if (!open) return
    const away = e => { if (!root.current.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') { setOpen(false); root.current.querySelector('button').focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key) }
  }, [open])

  function toggleTheme() {
    document.documentElement.classList.toggle('dark', !dark)
    try { localStorage.setItem('theme', dark ? 'light' : 'dark') } catch { /* private mode: applies to this visit only */ }
    setDark(!dark)
  }
  const item = 'block w-full text-left px-4 py-2.5 hover:bg-sunken'

  return (
    <div ref={root} className="relative">
      <button aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex items-center gap-1.5 h-10 px-2 font-bold hover:text-pen">
        {name || 'Account'}
        <svg viewBox="0 0 10 6" className={`w-2.5 ${open ? 'rotate-180' : ''}`} aria-hidden="true"><path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-56 bg-surface border border-ink rounded py-1 z-50">
          <button className={item} onClick={() => { setOpen(false); onImport() }}>Import a study plan</button>
          <button className={item} onClick={toggleTheme}>{dark ? 'Use light theme' : 'Use dark theme'}</button>
          <button className={`${item} border-t border-line`} onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </div>
  )
}
